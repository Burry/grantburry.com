import { frame, init } from 'vgpu'

import { all, need, observe, onEnd } from '@/lib/island'
import { getSettings } from '@/lib/settings'
import { on } from '@/lib/signals'
import { BRIGHT, hasGpu, openSurface, peak, pixels } from '@/scene/surface'

import { createCamera } from './camera'
import { towards } from './cells'
import { createGlobe } from './globe'
import { type Point, trackHands } from './hands'
import { createLabels, type Pin } from './labels'
import { createMotion } from './motion'
import { PINS } from './views'

/** How close a click has to come to a tower, in pixels. */
const NEARBY = 20

interface Options {
  force: boolean
  signal: AbortSignal
  /** Someone picked a place on the globe. */
  onPick: (name: string) => void
}

/** Starts the globe, unless this machine has no GPU for it. */
export async function mountGlobe(
  stage: HTMLElement,
  { force, signal, onPick }: Options
) {
  if (!(await hasGpu(force))) return
  const canvas = need<HTMLCanvasElement>(stage, 'canvas')
  const names = all(stage, '[data-place]')
  const gpu = await init({ powerPreference: 'high-performance' })
  const globe = createGlobe(gpu)
  const labels = createLabels(names)
  const motion = createMotion()

  const density = () => Math.min(devicePixelRatio, 3)
  const size = () => [stage.clientWidth, stage.clientHeight] as const
  const open = () =>
    openSurface(gpu, canvas, {
      alphaMode: 'opaque',
      size: pixels(...size(), density()),
      depth: true,
      msaa: true
    })
  let surface = open()
  await globe.compile(surface)

  const life = new AbortController()
  const { signal: alive } = life
  let camera = createCamera(motion.pose, ...size())
  let pins: Pin[] = []
  let seen = false
  let request = 0
  let last = 0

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
      const [x, y, z] = direction
      const at = camera.project([x * top, y * top, z * top])
      const foot = camera.project(direction)
      const inside = at.x > 0 && at.x < width && at.y > 0 && at.y < height
      const weight = pin.name === picked ? Infinity : pin.weight
      return inside ? [{ ...at, foot, label, weight }] : []
    })
  }

  function draw(now: number) {
    request = 0
    if (alive.aborted || !seen) return
    const moving = motion.advance(
      Math.min((now - last) / 1000, 0.1),
      getSettings().motion
    )
    last = now

    const { state, pose } = motion
    const [width, height] = size()
    // Towers keep their size on the screen, more or less.
    const scale = Math.min(pose.reach, 1)
    camera = createCamera(pose, width, height)
    frame(gpu, (encoder) =>
      globe.draw(encoder, surface, {
        ...state,
        camera,
        middle: towards([pose.lat, pose.lon]),
        drift: [-pose.lon, pose.lat],
        towers: state.towers.map((tower) => ({
          ...tower,
          height: tower.height * scale
        })),
        size: [width, height],
        density: density(),
        peak: peak()
      })
    )
    pins = locate(width, height, scale)
    labels.place(pins, width, !moving)
    stage.toggleAttribute('data-drawn', true)
    if (moving) invalidate()
  }

  function invalidate() {
    if (request || !seen || alive.aborted) return
    // After a pause, time goes on from where it stopped.
    if (performance.now() - last > 100) last = performance.now()
    request = requestAnimationFrame(draw)
  }

  const fit = () => {
    surface.resize(pixels(...size(), density()))
    labels.forget()
    invalidate()
  }
  const reopen = () => {
    surface.dispose()
    surface = open()
    invalidate()
  }
  observe(new ResizeObserver(fit), [stage], alive)
  observe(
    new IntersectionObserver((entries) => {
      seen = entries.at(-1)?.isIntersecting ?? false
      invalidate()
    }),
    [stage],
    alive
  )
  matchMedia(BRIGHT).addEventListener('change', reopen, { signal: alive })
  on('settings', invalidate, alive)

  /** The place at a point, by its name or its tower. */
  function placeAt({ x, y }: Point) {
    const away = (pin: Point) => Math.hypot(pin.x - x, pin.y - y)
    const [nearest] = pins
      .filter((pin) => away(pin) < NEARBY)
      .sort((a, b) => away(a) - away(b))
    return (labels.at(x, y) ?? nearest?.label)?.dataset.place
  }
  function turn(x: number, y: number) {
    // Circles of latitude get smaller towards the poles.
    const ring = Math.max(0.3, Math.cos((motion.pose.lat * Math.PI) / 180))
    motion.drag(y * camera.pixel, (-x * camera.pixel) / ring)
    invalidate()
  }
  trackHands(
    stage,
    {
      turn,
      hover: (at) => stage.toggleAttribute('data-over', Boolean(placeAt(at))),
      touch(now) {
        Object.assign(motion.state, now)
        if (now.held) motion.stop()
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
    alive
  )

  function dispose() {
    if (alive.aborted) return
    life.abort()
    cancelAnimationFrame(request)
    stage.removeAttribute('data-drawn')
    surface.dispose()
    gpu.dispose()
  }
  void gpu.lost.then(({ reason, message }) => {
    dispose()
    if (reason === 'destroyed') return
    console.warn('WebGPU device lost:', message)
    stage.hidden = true
  })
  onEnd(signal, dispose)
  if (signal.aborted) dispose()

  return {
    /** Turns to a place, or to all of them. */
    show(...where: Parameters<typeof motion.show>) {
      motion.show(...where)
      invalidate()
    }
  }
}

export type Globe = NonNullable<Awaited<ReturnType<typeof mountGlobe>>>
