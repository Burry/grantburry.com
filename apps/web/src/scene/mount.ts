import { frame, init, surface } from 'vgpu'

import { getSettings, onSettings } from '@/lib/settings'
import { on } from '@/lib/signals'
import { expand } from '@/wordmark/expand'
import { placeWordmark } from '@/wordmark/place'

import { createScene, QUIET_ZONES } from './scene'
import { elementSlab, letterSlabs, type Slab, type SlabKind } from './slabs'

const MAX_PIXELS = 3_000_000
const MIN_DENSITY = 0.5
const SLOW_FRAME = 24
const HDR_PEAK = 4
const POWER_ON = 0.55
const GROW = 1.9

const clamp = (value: number) => Math.min(1, Math.max(0, value))
const damp = (from: number, to: number, rate: number, dt: number) =>
  to + (from - to) * Math.exp(-rate * dt)

export interface SceneOptions {
  /** Skip straight to the finished wordmark. */
  settled: boolean
  /** Also run on software renderers, which draw about a frame a second. */
  force: boolean
}

/** Starts the scene, or returns nothing when this machine has no GPU for it. */
export async function mountScene(
  canvas: HTMLCanvasElement,
  { settled, force }: SceneOptions
) {
  const root = document.documentElement
  const adapter = await navigator.gpu?.requestAdapter()
  if (!adapter || (adapter.info.isFallbackAdapter && !force)) return

  const gpu = await init({ powerPreference: 'high-performance' })
  const bright = matchMedia('(dynamic-range: high)')
  const narrow = matchMedia('(max-width: 47.99rem)')
  const docks = matchMedia('(min-width: 64rem)')
  const fit = () =>
    Math.min(
      devicePixelRatio,
      2,
      Math.sqrt(MAX_PIXELS / (innerWidth * innerHeight))
    )

  let density = force ? MIN_DENSITY : fit()
  let width = innerWidth
  let height = innerHeight
  const pixels = () =>
    [
      Math.max(1, Math.round(width * density)),
      Math.max(1, Math.round(height * density))
    ] as const

  const output = surface(gpu, canvas, {
    format: 'rgba16float',
    alphaMode: 'opaque',
    autoResize: false,
    size: pixels()
  })
  const scene = createScene(gpu, pixels())

  let peak = 1
  function configure() {
    const hdr = getSettings().hdr && bright.matches
    peak = hdr ? HDR_PEAK : 1
    output.context.configure({
      device: gpu.gpu,
      format: 'rgba16float',
      colorSpace: 'srgb',
      alphaMode: 'opaque',
      toneMapping: { mode: hdr ? 'extended' : 'standard' }
    })
  }
  configure()
  await scene.compile(output)

  let disposed = false
  let request = 0
  let last = performance.now()
  let time = 0
  let slow = 0
  let frames = 0
  let introTime = settled || !getSettings().motion ? Infinity : 0
  let energy = 0
  const pointer = { x: width / 2, y: height / 2, pull: 0, seen: false }
  const eye = { x: width / 2, y: height / 2 }
  const pulse = { age: 99, color: [1, 1, 1] as [number, number, number] }
  const activity = new WeakMap<Element, number>()

  function resize() {
    output.resize(pixels())
    scene.resize(pixels())
  }

  function trackSpeed(ms: number) {
    if (document.hidden || ms > 1000) return
    slow = damp(slow, ms, 2, ms / 1000)
    frames += 1
    if (frames < 40 || slow < SLOW_FRAME || density <= MIN_DENSITY) return
    density = Math.max(MIN_DENSITY, density * 0.8)
    frames = 0
    resize()
  }

  function wordmark(): Slab[] {
    const logo = document.querySelector('[data-logo]')?.getBoundingClientRect()
    const solid = 1 - clamp(introTime / POWER_ON)
    if (logo) {
      const scale = logo.width / 170
      return letterSlabs(
        expand(0, false),
        { x: logo.x, y: logo.y, scale },
        solid
      )
    }

    const box = document
      .querySelector('[data-wordmark]')
      ?.getBoundingClientRect()
    if (!box) return []
    const dock = docks.matches
      ? document.querySelector('[data-dock]')?.getBoundingClientRect()
      : undefined
    const place = placeWordmark({
      home: { x: box.x, y: box.y + scrollY, width: box.width },
      dock,
      stacked: narrow.matches,
      scroll: Math.max(0, scrollY),
      viewportHeight: height,
      grown: clamp((introTime - POWER_ON) / GROW)
    })
    root.dataset.docked = place.folded >= 1 ? 'yes' : 'no'
    return letterSlabs(expand(place.progress, narrow.matches), place, solid)
  }

  function elements(dt: number): Slab[] {
    const slabs: Slab[] = []
    for (const element of document.querySelectorAll<HTMLElement>(
      '[data-slab]'
    )) {
      const rect = element.getBoundingClientRect()
      if (rect.bottom < -80 || rect.top > height + 80) continue
      const hot = element.matches(':hover, :focus-visible') ? 1 : 0
      const goal = element.matches(':active') ? hot * 0.35 : hot
      const active = damp(activity.get(element) ?? 0, goal, 14, dt)
      activity.set(element, active)
      const kind = element.dataset.slab as SlabKind
      if (kind === 'row' && active < 0.01) continue
      slabs.push(elementSlab(kind, rect, active, time))
    }
    return slabs
  }

  function copy(): DOMRect[] {
    return Array.from(document.querySelectorAll('[data-quiet]'), (element) =>
      element.getBoundingClientRect()
    )
      .filter((rect) => rect.bottom > 0 && rect.top < height)
      .slice(0, QUIET_ZONES)
  }

  function draw(now: number) {
    request = 0
    if (disposed) return
    const ms = now - last
    const { motion } = getSettings()
    const dt = motion ? Math.min(ms / 1000, 0.05) : 10
    last = now
    if (motion) {
      trackSpeed(ms)
      time += dt
      introTime += force ? Math.min(ms / 1000, 0.25) : dt
      pulse.age += dt
      energy = damp(energy, 0, 2.5, dt)
      pointer.pull = damp(pointer.pull, pointer.seen ? 1 : 0, 3, dt)
      eye.x = damp(eye.x, width / 2 + (pointer.x - width / 2) * 0.22, 3, dt)
      eye.y = damp(eye.y, height / 2 + (pointer.y - height / 2) * 0.22, 3, dt)
    } else {
      introTime = Infinity
      pulse.age = 99
      energy = pointer.pull = 0
      eye.x = width / 2
      eye.y = height / 2
    }

    const page = scrollY / height
    const slabs = [...wordmark(), ...elements(dt)]
    frame(gpu, (encoder) =>
      scene.render(encoder, output, {
        time: time + 12,
        width,
        height,
        density,
        eye: { ...eye, z: Math.max(width, height) * 0.75 },
        brightness: 1 - 0.35 * clamp(page),
        pointer,
        energy,
        travel: time * 26 + scrollY * 1.4,
        twist: 0.26 * Math.sin(page * 1.15),
        pulse: {
          x: width / 2,
          y: height,
          z: 0,
          age: pulse.age,
          color: pulse.color
        },
        peak,
        fade: 1,
        slabs,
        quiet: copy()
      })
    )
    root.dataset.gpu = 'on'
    if (motion) invalidate()
  }

  function invalidate() {
    if (!request && !disposed) request = requestAnimationFrame(draw)
  }

  const events = new AbortController()
  const { signal } = events
  window.addEventListener(
    'resize',
    () => {
      width = innerWidth
      height = innerHeight
      density = Math.min(density, fit())
      resize()
      invalidate()
    },
    { signal }
  )
  window.addEventListener('scroll', invalidate, { signal, passive: true })
  window.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType === 'touch') return
      pointer.x = event.clientX
      pointer.y = event.clientY
      pointer.seen = true
      invalidate()
    },
    { signal, passive: true }
  )
  document.addEventListener(
    'pointerleave',
    () => {
      pointer.seen = false
      invalidate()
    },
    { signal }
  )
  for (const type of ['focusin', 'focusout', 'pointerdown', 'pointerup']) {
    window.addEventListener(type, invalidate, { signal })
  }
  bright.addEventListener('change', configure, { signal })

  const stops = [
    onSettings(() => {
      configure()
      last = performance.now()
      invalidate()
    }),
    on('pulse', ({ color }) => {
      pulse.age = 0
      pulse.color = color === 'red' ? [2.4, 0, 0] : [1, 1, 1]
      invalidate()
    }),
    on('key', () => {
      energy = Math.min(1, energy + 0.3)
      invalidate()
    }),
    on('replay', () => {
      introTime = 0
      invalidate()
    })
  ]

  function dispose() {
    if (disposed) return
    disposed = true
    events.abort()
    cancelAnimationFrame(request)
    for (const stop of stops) stop()
    delete root.dataset.gpu
    output.dispose()
    gpu.dispose()
  }
  void gpu.lost.then(({ reason, message }) => {
    if (reason !== 'destroyed') console.warn('WebGPU device lost:', message)
    dispose()
  })

  invalidate()
  return dispose
}
