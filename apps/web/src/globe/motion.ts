import type { Atlas } from '@/content/places'
import { clamp, damp } from '@/lib/math'

import { dot, type Pose } from './camera'
import { towards } from './cells'
import { lookFrom, PINS, poseFor, VIEWS } from './views'

/** How long the land takes to appear, in seconds. */
const APPEAR = 2
/** Degrees that the earth turns in a second, when nobody else turns it. */
const SPIN = 3
/** How long it waits for that after someone let go, in seconds. */
const REST = 3
/** How far someone can turn it up or down. */
const MAX_LATITUDE = 75
/** How close someone can come, and how far they can step back. */
const CLOSEST = 0.05
const FARTHEST = 1.6
/** Less than this is not worth another frame. */
const STILL = 1e-3

/** Everything that changes over time, without knowing how it is drawn. */
export function createMotion() {
  const pose: Pose = { ...VIEWS.lived }
  let target = pose
  let atlas: Atlas['id'] = 'lived'
  let picked: string | undefined
  let rested = 0
  const push = { lat: 0, lon: 0 }
  const towers = PINS.map(({ pointed }) => ({ height: 0, pointed, red: 0 }))
  const state = {
    time: 0,
    shown: 0,
    routes: 0,
    snow: 0,
    towers,
    /** Whether the pointer is on it, or even has hold of it. */
    hovered: false,
    held: false
  }

  const stop = () => {
    push.lat = push.lon = 0
  }
  function turn(lat: number, lon: number) {
    pose.lat = Math.max(-MAX_LATITUDE, Math.min(MAX_LATITUDE, pose.lat + lat))
    pose.lon += lon
    target = { ...target, lat: pose.lat, lon: pose.lon }
  }

  return {
    state,
    stop,
    get atlas() {
      return atlas
    },
    get picked() {
      return picked
    },
    /** On the way to somewhere far, it steps back to show more of the earth. */
    get pose(): Pose {
      const way = dot(
        towards([pose.lat, pose.lon]),
        towards([target.lat, target.lon])
      )
      const left = Math.acos(Math.min(1, way))
      return { ...pose, reach: pose.reach * (1 + left * 1.2 * pose.rise) }
    },

    show(id: Atlas['id'], name?: string) {
      atlas = id
      picked = name
      stop()
      const next = poseFor(id, name)
      const around = Math.round((pose.lon - next.lon) / 360) * 360
      target = { ...next, lon: next.lon + around }
    },

    /** Turns by degrees, and keeps most of the swing for afterwards. */
    drag(lat: number, lon: number) {
      turn(lat, lon)
      push.lat = push.lat * 0.6 + lat * 24
      push.lon = push.lon * 0.6 + lon * 24
      rested = 0
    },

    /** Comes closer by a factor, or steps back below 1. */
    zoom(by: number) {
      const reach = Math.min(FARTHEST, Math.max(CLOSEST, pose.reach / by))
      Object.assign(pose, lookFrom(reach))
      target = { ...target, ...lookFrom(reach) }
      rested = 0
    },

    /** Moves on by `dt` seconds, and tells whether there is more to come. */
    advance(dt: number, motion: boolean) {
      let moving = false
      const follow = (from: number, to: number, rate: number) => {
        if (!motion || Math.abs(to - from) < STILL) return to
        moving = true
        return damp(from, to, rate, dt)
      }
      state.time += motion ? dt : 0
      state.shown = motion ? clamp(state.shown + dt / APPEAR) : 1
      rested += dt

      if (motion && !state.held && Math.hypot(push.lat, push.lon) > 0.5) {
        turn(push.lat * dt, push.lon * dt)
        push.lat = damp(push.lat, 0, 3, dt)
        push.lon = damp(push.lon, 0, 3, dt)
        moving = true
      }
      const view = VIEWS[atlas]
      const whole = target.reach >= view.reach
      const idle = !picked && !state.hovered && rested > REST
      if (motion && view.spins && whole && idle)
        target = { ...target, lon: target.lon - SPIN * dt }

      for (const key of ['lat', 'lon', 'rise', 'tilt'] as const)
        pose[key] = follow(pose[key], target[key], 3)
      pose.reach = Math.exp(
        follow(Math.log(pose.reach), Math.log(target.reach), 3)
      )
      state.routes = follow(state.routes, view.routes, 3)
      state.snow = follow(state.snow, view.snows ? 1 : 0, 2)
      for (const [index, tower] of towers.entries()) {
        const pin = PINS[index]
        const here = pin?.atlas === atlas
        const red = here && pin.name === picked ? 1 : 0
        tower.height = follow(tower.height, here ? pin.height : 0, 5)
        tower.red = follow(tower.red, red, 10)
      }
      const lively = state.shown < 1 || state.routes > 0 || state.snow > 0
      return motion && (moving || lively)
    }
  }
}
