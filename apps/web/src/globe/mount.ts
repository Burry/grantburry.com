import { frame, type Gpu } from 'vgpu'

import { openCanvas, pixels, withGpu } from '@/lib/gpu'
import { all, need, observe, onEnd, watch } from '@/lib/island'
import { createLoop } from '@/lib/loop'
import { moves } from '@/lib/motion'
import { motionChange } from '@/lib/signals'

import { createCamera } from './camera'
import { createGlobe } from './globe'
import { type Point, trackHands } from './hands'
import { createLabels, type Pin } from './labels'
import { createMotion } from './motion'
import { RADIANS, times, towards } from './vector'
import { PINS } from './views'

/** How close a click has to come to a tower, in pixels. */
const NEARBY = 20
/** The longest step between two frames, in seconds. */
const LONGEST = 0.1

interface Reactions {
  /** Someone picked a place on the globe. */
  onPick: (name: string) => void
  onLost: () => void
}

/** Starts the globe, unless this machine has no GPU for it. */
export const mountGlobe = (
  stage: HTMLElement,
  { onPick, onLost }: Reactions,
  signal: AbortSignal
) => withGpu((gpu, alive) => start(gpu, stage, onPick, alive), onLost, signal)

async function start(
  gpu: Gpu,
  stage: HTMLElement,
  onPick: (name: string) => void,
  signal: AbortSignal
) {
  const names = all(stage, '[data-place]')
  const globe = createGlobe(gpu)
  const labels = createLabels(names)
  const motion = createMotion()

  const density = () => Math.min(devicePixelRatio, 3)
  const size = () => [stage.clientWidth, stage.clientHeight] as const
  const canvas = openCanvas(
    gpu,
    need(stage, 'canvas', HTMLCanvasElement),
    {
      alphaMode: 'opaque',
      size: () => pixels(...size(), density()),
      depth: true,
      msaa: true,
      onDisplay: fit
    },
    signal
  )
  await globe.compile(canvas.surface)

  let camera = createCamera(motion.pose, ...size())
  let pins: Pin[] = []
  let seen = false

  /** Where the towers are in the picture that `camera` takes. */
  function locate(width: number, height: number, scale: number): Pin[] {
    const { state, atlas, picked } = motion
    if (state.shown < 0.6) return []
    return PINS.flatMap((pin, index) => {
      const label = names[index]
      const direction = globe.directions[index]
      if (pin.atlas !== atlas || !label || !direction) return []
      if (camera.facing(direction) < 0.12) return []
      const top = 1 + (state.towers[index]?.height ?? 0) * scale
      const at = camera.project(times(direction, top))
      const foot = camera.project(direction)
      const inside = at.x > 0 && at.x < width && at.y > 0 && at.y < height
      const weight = pin.name === picked ? Infinity : pin.weight
      return inside ? [{ ...at, foot, label, weight }] : []
    })
  }

  function draw(passed: number) {
    if (!seen) return false
    const moving = motion.advance(Math.min(passed, LONGEST), moves())
    const { state, pose } = motion
    const [width, height] = size()
    // Towers keep their size on the screen, more or less.
    const scale = Math.min(pose.reach, 1)
    camera = createCamera(pose, width, height)
    frame(gpu, (encoder) => {
      globe.draw(encoder, canvas.surface, {
        time: state.time,
        shown: state.shown,
        routes: state.routes,
        snow: state.snow,
        camera,
        middle: towards([pose.lat, pose.lon]),
        drift: [-pose.lon, pose.lat],
        towers: state.towers.map(({ height: tall, ...tower }) => ({
          ...tower,
          height: tall * scale
        })),
        size: [width, height],
        density: density(),
        peak: canvas.peak
      })
    })
    pins = locate(width, height, scale)
    labels.place(pins, width, !moving)
    stage.toggleAttribute('data-drawn', true)
    return moving
  }
  const invalidate = createLoop(draw, signal)

  function fit() {
    canvas.resize()
    labels.forget()
    invalidate()
  }
  const see = (now: boolean) => {
    seen = now
    invalidate()
  }
  observe(new ResizeObserver(fit), [stage], signal)
  watch(stage, see, signal)
  motionChange.on(invalidate, signal)
  onEnd(signal, () => delete stage.dataset.drawn)

  /** The place at a point, by its name or its tower. */
  function placeAt({ x, y }: Point) {
    const away = (pin: Point) => Math.hypot(pin.x - x, pin.y - y)
    const [nearest] = pins
      .filter((pin) => away(pin) < NEARBY)
      .toSorted((a, b) => away(a) - away(b))
    return (labels.at(x, y) ?? nearest?.label)?.dataset.place
  }
  function turn(x: number, y: number) {
    // Circles of latitude get smaller towards the poles.
    const ring = Math.max(0.3, Math.cos(motion.pose.lat * RADIANS))
    motion.drag(y * camera.pixel, (-x * camera.pixel) / ring)
    invalidate()
  }
  trackHands(
    stage,
    {
      turn,
      hover: (at) => stage.toggleAttribute('data-over', Boolean(placeAt(at))),
      touch({ hovered = motion.state.hovered, held = motion.state.held }) {
        const { state } = motion
        if (hovered === state.hovered && held === state.held) return
        Object.assign(state, { hovered, held })
        if (held) motion.stop()
        invalidate()
      },
      zoom({ x, y }, by) {
        const before = motion.pose.reach
        motion.zoom(by)
        const [width, height] = size()
        camera = createCamera(motion.pose, width, height)
        // What is between the fingers stays there.
        const rest = 1 - before / motion.pose.reach
        turn((x - width / 2) * rest, (y - height / 2) * rest)
        motion.stop()
      },
      press(at) {
        const name = placeAt(at)
        if (name) onPick(name)
      }
    },
    signal
  )

  return {
    /** Turns to a place, or to all of them. */
    show(...where: Parameters<typeof motion.show>) {
      motion.show(...where)
      invalidate()
    }
  }
}

export type Globe = Awaited<ReturnType<typeof start>>
