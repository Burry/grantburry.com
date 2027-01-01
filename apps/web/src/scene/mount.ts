import { frame, init } from 'vgpu'

import { observe, onEnd } from '@/lib/island'
import { clamp, damp } from '@/lib/math'
import { getSettings } from '@/lib/settings'
import { on, type Signals } from '@/lib/signals'
import { expand } from '@/wordmark/expand'
import { createFollower } from '@/wordmark/follow'
import { LOGO_WIDTH, STACKED } from '@/wordmark/letters'
import { foldedAt, placeWordmark } from '@/wordmark/place'

import { packBars } from './bars'
import { boxOf, BRIGHT, type Canvases, createDisplay, DOCKS } from './display'
import { createScene } from './scene'

/** Keeps the corridor's bright frames off the edges of a page at rest. */
const START = 360
/** The intro, in seconds: the logo lights up, and then it grows. */
const POWER_ON = 0.55
const GROW = 1.9

export interface SceneOptions {
  /** Skip straight to the finished wordmark. */
  settled: boolean
  /** Also run on software renderers, which draw a few frames a second. */
  force: boolean
  signal: AbortSignal
}

/** Starts the scene, unless this machine has no GPU for it. */
export async function mountScene(
  canvases: Canvases,
  { settled, force, signal }: SceneOptions
): Promise<boolean> {
  const root = document.documentElement
  const adapter = await navigator.gpu?.requestAdapter()
  if (!adapter || (adapter.info.isFallbackAdapter && !force)) return false

  const gpu = await init({ powerPreference: 'high-performance' })
  const scene = createScene(gpu)
  const display = createDisplay(gpu, canvases)
  const stacked = matchMedia(STACKED)
  const docks = matchMedia(DOCKS)
  await scene.compile(display.grid, display.wordmark)

  const life = new AbortController()
  const { signal: alive } = life
  let request = 0
  let last = performance.now()
  let time = 0
  let drawn = ''
  let shifted = ''
  let introTime = settled || !getSettings().motion ? Infinity : 0
  let energy = 0
  const fold = createFollower()
  const { width, height } = display.page
  const pointer = { x: width / 2, y: height / 2, pull: 0, seen: false }
  const eye = { x: width / 2, y: height / 2 }
  const pulse = { age: 99, color: [1, 1, 1] as [number, number, number] }

  /**
   * Where the letters are, and how much is spelled out. `top` is where their
   * canvas is. Everything comes from the same measurement and not from
   * `scrollY`, which disagrees with it while Safari lets the page bounce.
   */
  function letters(dt: number, top: number) {
    const logo = boxOf('[data-logo]')
    if (logo) {
      const scale = logo.width / LOGO_WIDTH
      return { place: { x: logo.x, y: logo.y, scale }, progress: 0 }
    }
    const home = boxOf('[data-wordmark]')
    if (!home) return
    const target = foldedAt(Math.max(0, scrollY), display.page.height)
    const folded = getSettings().motion
      ? fold.step(target, dt)
      : fold.jump(target)
    const place = placeWordmark({
      home: {
        x: home.x,
        y: top + home.y - root.getBoundingClientRect().top,
        width: home.width
      },
      dock: docks.matches ? boxOf('[data-dock]') : undefined,
      stacked: stacked.matches,
      folded,
      grown: clamp((introTime - POWER_ON) / GROW)
    })
    root.toggleAttribute('data-docked', folded >= 1)
    return { place, progress: place.progress }
  }

  /** Moves everything that depends on time. */
  function advance(ms: number) {
    const dt = Math.min(ms / 1000, 0.05)
    const { width, height } = display.page
    if (!getSettings().motion) {
      introTime = Infinity
      pulse.age = 99
      energy = pointer.pull = 0
      eye.x = width / 2
      eye.y = height / 2
      return dt
    }
    time += dt
    introTime += force ? Math.min(ms / 1000, 0.25) : dt
    pulse.age += dt
    energy = damp(energy, 0, 2.5, dt)
    pointer.pull = damp(pointer.pull, pointer.seen ? 1 : 0, 3, dt)
    eye.x = damp(eye.x, width / 2 + (pointer.x - width / 2) * 0.22, 3, dt)
    eye.y = damp(eye.y, height / 2 + (pointer.y - height / 2) * 0.22, 3, dt)
    return dt
  }

  /** The blocks in the page look from the same place as the scene. */
  function shareEye() {
    const { width, height } = display.page
    const shift = [eye.x - width / 2, eye.y - height / 2].map(Math.round)
    if (shifted === (shifted = String(shift))) return
    const style = document.querySelector<HTMLElement>('[data-slabs]')?.style
    style?.setProperty('--eye-x', `${shift[0]}px`)
    style?.setProperty('--eye-y', `${shift[1]}px`)
  }

  function draw(now: number) {
    request = 0
    if (alive.aborted || 'covered' in root.dataset) return
    const dt = advance(now - last)
    last = now
    shareEye()

    const { page, peak, strip } = display
    const { width, height } = page
    const scrolled = scrollY / height
    const view = {
      time: time + 12,
      width,
      height,
      eye: { ...eye, z: Math.max(width, height) * 0.75 },
      brightness: 1 - 0.35 * clamp(scrolled),
      pointer,
      energy,
      travel: START + time * 26 + scrollY * 1.4,
      twist: 0.26 * Math.sin(scrolled * 1.15),
      pulse: { x: width / 2, y: height, z: 0, ...pulse },
      peak
    }
    // Below the hero, the corridor leaves the bright light to the content.
    const corridor = { ...view, peak: 1 + (peak - 1) * (1 - clamp(scrolled)) }

    const { top } = canvases.wordmark.getBoundingClientRect()
    const spelled = letters(dt, top)
    const flat = 1 - clamp(introTime / POWER_ON)
    const state = JSON.stringify(
      [spelled, flat, top, eye.x, eye.y],
      (_, value: unknown) =>
        typeof value === 'number' ? Math.round(value * 1000) / 1000 : value
    )
    const moved = state !== drawn && top + strip.height >= 0
    if (moved) drawn = state

    frame(gpu, (encoder) => {
      const { reach, density } = display
      scene.grid(encoder, display.grid, corridor, { ...reach, density })
      if (!moved) return
      const bars = spelled
        ? packBars(
            expand(spelled.progress, stacked.matches),
            spelled.place,
            flat
          )
        : packBars([], { x: 0, y: 0, scale: 1 })
      const crop = { x: 0, y: top, width, ...strip }
      scene.wordmark(encoder, display.wordmark, view, crop, bars)
    })
    root.toggleAttribute('data-gpu', true)
    if (!getSettings().motion) return
    if (!force) void display.keepUp()
    invalidate()
  }

  function invalidate() {
    if (!request && !alive.aborted) request = requestAnimationFrame(draw)
  }

  const relayout = () => {
    display.fit()
    drawn = ''
    invalidate()
  }
  window.addEventListener('resize', relayout, { signal: alive })
  observe(new ResizeObserver(relayout), [display.box, canvases.grid], alive)
  window.addEventListener('scroll', invalidate, {
    signal: alive,
    passive: true
  })
  window.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType === 'touch') return
      pointer.x = event.clientX
      pointer.y = event.clientY
      pointer.seen = true
      invalidate()
    },
    { signal: alive, passive: true }
  )
  document.addEventListener(
    'pointerleave',
    () => {
      pointer.seen = false
      invalidate()
    },
    { signal: alive }
  )
  const reopen = () => {
    display.open()
    drawn = ''
    last = performance.now()
    invalidate()
  }
  matchMedia(BRIGHT).addEventListener('change', reopen, { signal: alive })

  const listen = <K extends keyof Signals>(
    name: K,
    react: (detail: Signals[K]) => void
  ) =>
    on(
      name,
      (detail) => {
        react(detail)
        invalidate()
      },
      alive
    )
  listen('settings', reopen)
  listen('pulse', ({ color }) => {
    pulse.age = 0
    pulse.color = color === 'red' ? [1, 0, 0] : [1, 1, 1]
  })
  listen('key', () => {
    energy = Math.min(1, energy + 0.3)
  })
  listen('replay', () => {
    introTime = 0
  })
  listen('uncover', () => {
    last = performance.now()
  })

  function dispose() {
    if (alive.aborted) return
    life.abort()
    cancelAnimationFrame(request)
    delete root.dataset.gpu
    display.dispose()
    gpu.dispose()
  }
  void gpu.lost.then(({ reason, message }) => {
    if (reason !== 'destroyed') console.warn('WebGPU device lost:', message)
    dispose()
  })
  onEnd(signal, dispose)
  // It may have ended while the shaders were compiling.
  if (signal.aborted) dispose()

  invalidate()
  return true
}
