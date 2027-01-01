import { frame, init } from 'vgpu'

import { all, need, observe, onEnd } from '@/lib/island'
import { getSettings } from '@/lib/settings'
import { on } from '@/lib/signals'
import { BRIGHT, hasGpu, openSurface, peak, pixels } from '@/scene/surface'

import { createCamera } from './camera'
import { towards } from './cells'
import { createGlobe } from './globe'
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

  function locate(width: number, height: number, scale: number) {
    const { state, atlas, picked } = motion
    if (state.shown < 0.6) return []
    const order = (index: number) => {
      const { name, weight } = PINS[index] ?? { name: '', weight: 0 }
      return name === picked ? Infinity : weight
    }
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
      return inside ? [{ ...at, foot, label, order: order(index) }] : []
      // The lowest ones come first, because names go up from there.
    }).sort((a, b) => b.order - a.order || b.y - a.y)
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

  const listen = <K extends keyof HTMLElementEventMap>(
    name: K,
    react: (event: HTMLElementEventMap[K]) => void
  ) => stage.addEventListener(name, react, { signal: alive })
  let from = { x: 0, y: 0 }
  let dragged = false
  listen('pointerdown', ({ clientX, clientY }) => {
    from = { x: clientX, y: clientY }
    motion.state.held = true
    dragged = false
    motion.stop()
  })
  /** The place under the pointer, by its name or its tower. */
  function placeAt({ clientX, clientY }: PointerEvent) {
    const { left, top } = stage.getBoundingClientRect()
    const [x, y] = [clientX - left, clientY - top]
    const away = (pin: { x: number; y: number }) =>
      Math.hypot(pin.x - x, pin.y - y)
    const [nearest] = pins
      .filter((pin) => away(pin) < NEARBY)
      .sort((a, b) => away(a) - away(b))
    return (labels.at(x, y) ?? nearest?.label)?.dataset.place
  }
  listen('pointermove', (event) => {
    motion.state.hovered = event.pointerType !== 'touch'
    if (!motion.state.held) {
      stage.toggleAttribute('data-over', Boolean(placeAt(event)))
      return
    }
    const [x, y] = [event.clientX - from.x, event.clientY - from.y]
    if (!dragged) {
      if (Math.hypot(x, y) < 5) return
      stage.setPointerCapture(event.pointerId)
      dragged = true
    }
    from = { x: event.clientX, y: event.clientY }
    // Circles of latitude get smaller towards the poles.
    const ring = Math.max(0.3, Math.cos((motion.pose.lat * Math.PI) / 180))
    motion.drag(y * camera.pixel, (-x * camera.pixel) / ring)
    invalidate()
  })
  listen('pointerup', (event) => {
    if (!motion.state.held) return
    motion.state.held = false
    invalidate()
    const name = !dragged && placeAt(event)
    if (name) onPick(name)
  })
  listen('pointercancel', () => {
    motion.state.held = false
  })
  listen('pointerleave', () => {
    motion.state.hovered = false
  })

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
