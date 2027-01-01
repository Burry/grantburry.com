import { HDR_PEAK } from '@workspace/ui/lib/hdr'
import { frame, init, type Surface, surface } from 'vgpu'

import { getSettings, onSettings } from '@/lib/settings'
import { on } from '@/lib/signals'
import { expand } from '@/wordmark/expand'
import { createFollower } from '@/wordmark/follow'
import { LOGO_WIDTH, STACKED } from '@/wordmark/letters'
import { foldedAt, placeWordmark } from '@/wordmark/place'

import { packBars, type Placement } from './bars'
import { createScene } from './scene'

/** Keeps the corridor's bright frames off the edges of a page at rest. */
const START = 360
/** Enough for a 6K display. Anything larger gets slightly fewer pixels. */
const MAX_PIXELS = 20_400_000
/** What no display goes below, however slow its GPU, unless it has less. */
const MIN_DENSITY = 2
/** The longest a GPU may take for a frame, in milliseconds. */
const SLOW_FRAME = 22
/** How many frames in a row have to take that long. */
const SLOW_FRAMES = 40
const POWER_ON = 0.55
const GROW = 1.9

const clamp = (value: number) => Math.min(1, Math.max(0, value))
const damp = (from: number, to: number, rate: number, dt: number) =>
  to + (from - to) * Math.exp(-rate * dt)

export interface SceneOptions {
  /** Skip straight to the finished wordmark. */
  settled: boolean
  /** Also run on software renderers, which draw a few frames a second. */
  force: boolean
}

export interface Canvases {
  grid: HTMLCanvasElement
  wordmark: HTMLCanvasElement
}

/** Starts the scene, or returns nothing when this machine has no GPU for it. */
export async function mountScene(
  canvases: Canvases,
  { settled, force }: SceneOptions
) {
  const root = document.documentElement
  const adapter = await navigator.gpu?.requestAdapter()
  if (!adapter || (adapter.info.isFallbackAdapter && !force)) return

  const gpu = await init({ powerPreference: 'high-performance' })
  const scene = createScene(gpu)
  const bright = matchMedia('(dynamic-range: high)')
  const stacked = matchMedia(STACKED)
  const docks = matchMedia('(min-width: 64rem)')

  // The box the corridor stands in is as large as the page's viewport. Unlike
  // `innerWidth`, it keeps its size when someone zooms in, as canvases do.
  const box = canvases.grid.parentElement ?? root
  let width = box.clientWidth
  let height = box.clientHeight
  /** What the corridor's canvas shows. It may reach past the viewport. */
  let reach = { x: 0, y: 0, width, height }
  let ratio = devicePixelRatio
  let peak = 1
  let density = 1
  let strip = { top: 0, height: 1, density: 1 }
  let grid: Surface | undefined
  let wordmark: Surface | undefined
  let drawn = ''

  /** One canvas pixel per device pixel, until that is more than a 6K screen. */
  const native = () =>
    Math.min(ratio, Math.sqrt(MAX_PIXELS / (reach.width * reach.height)))

  const size = (w: number, h: number, scale: number) =>
    [
      Math.max(1, Math.round(w * scale)),
      Math.max(1, Math.round(h * scale))
    ] as const

  function measure() {
    const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = canvases.grid
    const before = JSON.stringify([width, height, reach, ratio, strip])
    width = box.clientWidth
    height = box.clientHeight
    reach = {
      x: offsetLeft,
      y: offsetTop,
      width: offsetWidth,
      height: offsetHeight
    }
    ratio = devicePixelRatio
    const home = document
      .querySelector('[data-wordmark], [data-logo]')
      ?.getBoundingClientRect()
    const above = root.getBoundingClientRect().top
    // Room under the letters for their depth and their glow.
    const room = 40 + (home?.height ?? 0) * 0.9
    const tall = (home ? home.bottom - above : 0) + room
    strip = {
      top: 0,
      // Positions come out a hair different at every scroll position, and a new
      // size clears the canvas.
      height:
        Math.abs(tall - strip.height) < 1 ? strip.height : Math.ceil(tall),
      // Ordinary displays get four pixels for every one of their own.
      density: ratio < 2 ? ratio * 2 : ratio
    }
    const { style } = canvases.wordmark
    style.height = `${strip.height}px`
    // The canvas scrolls with the page, until its letters are where they dock.
    const dock = docks.matches
      ? document.querySelector('[data-dock]')?.getBoundingClientRect()
      : undefined
    style.position = dock ? 'sticky' : 'absolute'
    style.top = dock && home ? `${dock.top - (home.top - above)}px` : '0px'
    const changed =
      JSON.stringify([width, height, reach, ratio, strip]) !== before
    if (changed) density = native()
    return changed
  }

  function resize() {
    grid?.resize(size(reach.width, reach.height, density))
    wordmark?.resize(size(width, strip.height, strip.density))
    drawn = ''
  }

  function open() {
    const hdr = bright.matches
    peak = hdr ? HDR_PEAK : 1
    grid?.dispose()
    wordmark?.dispose()
    // Half floats can go past white. Without HDR they only cost bandwidth.
    const format = hdr
      ? 'rgba16float'
      : navigator.gpu.getPreferredCanvasFormat()
    grid = surface(gpu, canvases.grid, {
      format,
      alphaMode: 'opaque',
      autoResize: false,
      size: size(reach.width, reach.height, density)
    })
    wordmark = surface(gpu, canvases.wordmark, {
      format,
      alphaMode: 'premultiplied',
      autoResize: false,
      size: size(width, strip.height, strip.density),
      depth: true,
      msaa: true
    })
    if (hdr) {
      for (const { context, output } of [
        { context: grid.context, output: 'opaque' },
        { context: wordmark.context, output: 'premultiplied' }
      ] as const) {
        context.configure({
          device: gpu.gpu,
          format,
          colorSpace: 'srgb',
          alphaMode: output,
          toneMapping: { mode: 'extended' }
        })
      }
    }
    drawn = ''
    return { grid, wordmark }
  }

  measure()
  const first = open()
  await scene.compile(first.grid, first.wordmark)

  let disposed = false
  let request = 0
  let last = performance.now()
  let time = 0
  let slow = 0
  let shifted = ''
  let introTime = settled || !getSettings().motion ? Infinity : 0
  let energy = 0
  const fold = createFollower()
  const pointer = { x: width / 2, y: height / 2, pull: 0, seen: false }
  const eye = { x: width / 2, y: height / 2 }
  const pulse = { age: 99, color: [1, 1, 1] as [number, number, number] }

  /**
   * Draws fewer pixels when the GPU can't keep up. The time between frames says
   * nothing about that. A phone that saves power draws every other frame, and a
   * busy page skips some, which is no reason to blur the picture.
   */
  async function trackSpeed() {
    const start = performance.now()
    await gpu.gpu.queue.onSubmittedWorkDone()
    slow = performance.now() - start > SLOW_FRAME ? slow + 1 : 0
    const floor = Math.min(MIN_DENSITY, native())
    if (disposed || slow < SLOW_FRAMES || density <= floor) return
    density = Math.max(floor, density * 0.85)
    slow = 0
    grid?.resize(size(reach.width, reach.height, density))
  }

  /**
   * Where the letters are in the viewport, and how much is spelled out. `top` is
   * where their canvas is. The browser moves that, so all positions come from
   * the same measurement and none from `scrollY`. That one goes below zero when
   * Safari lets the page bounce, and then the two don't add up.
   */
  function letters(
    dt: number,
    top: number
  ): { place: Placement; progress: number } | undefined {
    const logo = document.querySelector('[data-logo]')?.getBoundingClientRect()
    if (logo) {
      const scale = logo.width / LOGO_WIDTH
      return { place: { x: logo.x, y: logo.y, scale }, progress: 0 }
    }
    const box = document
      .querySelector('[data-wordmark]')
      ?.getBoundingClientRect()
    if (!box) return
    const target = foldedAt(Math.max(0, scrollY), height)
    const folded = getSettings().motion
      ? fold.step(target, dt)
      : fold.jump(target)
    const place = placeWordmark({
      home: {
        x: box.x,
        y: top + box.y - root.getBoundingClientRect().top,
        width: box.width
      },
      dock: docks.matches
        ? document.querySelector('[data-dock]')?.getBoundingClientRect()
        : undefined,
      stacked: stacked.matches,
      folded,
      grown: clamp((introTime - POWER_ON) / GROW)
    })
    const docked = folded >= 1 ? 'yes' : 'no'
    if (root.dataset.docked !== docked) root.dataset.docked = docked
    return { place, progress: place.progress }
  }

  function draw(now: number) {
    request = 0
    if (disposed || !grid || !wordmark || 'covered' in root.dataset) return
    const ms = now - last
    const { motion } = getSettings()
    const dt = Math.min(ms / 1000, 0.05)
    last = now
    if (motion) {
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

    // The blocks in the page look from the same place as the scene.
    const shift = [eye.x - width / 2, eye.y - height / 2].map(Math.round)
    if (String(shift) !== shifted) {
      shifted = String(shift)
      const slabs = document.querySelector<HTMLElement>('[data-slabs]')
      slabs?.style.setProperty('--eye-x', `${shift[0]}px`)
      slabs?.style.setProperty('--eye-y', `${shift[1]}px`)
    }

    const page = scrollY / height
    const view = {
      time: time + 12,
      width,
      height,
      eye: { ...eye, z: Math.max(width, height) * 0.75 },
      brightness: 1 - 0.35 * clamp(page),
      pointer,
      energy,
      travel: START + time * 26 + scrollY * 1.4,
      twist: 0.26 * Math.sin(page * 1.15),
      pulse: { x: width / 2, y: height, z: 0, ...pulse },
      peak
    }

    // The browser scrolls the canvas of the letters, which keeps them together
    // with the page whatever the frame rate.
    const top = canvases.wordmark.getBoundingClientRect().top
    const spelled = letters(dt, top)
    const gone = top + strip.height < 0
    const flat = 1 - clamp(introTime / POWER_ON)
    const state = JSON.stringify(
      [spelled, flat, top, eye.x, eye.y],
      (_, value: unknown) =>
        typeof value === 'number' ? Math.round(value * 1000) / 1000 : value
    )
    const moved = state !== drawn && !gone
    if (moved) drawn = state

    // Below the hero, the corridor leaves the bright light to the content.
    const corridor = { ...view, peak: 1 + (peak - 1) * (1 - clamp(page)) }
    const targets = { grid, wordmark }
    frame(gpu, (encoder) => {
      scene.grid(encoder, targets.grid, corridor, { ...reach, density })
      if (!moved) return
      const bars = spelled
        ? packBars(
            expand(spelled.progress, stacked.matches),
            spelled.place,
            flat
          )
        : packBars([], { x: 0, y: 0, scale: 1 })
      const crop = { x: 0, y: top, width, ...strip }
      scene.wordmark(encoder, targets.wordmark, view, crop, bars)
    })
    if (motion && !force) void trackSpeed()
    if (root.dataset.gpu !== 'on') root.dataset.gpu = 'on'
    if (motion) invalidate()
  }

  function invalidate() {
    if (!request && !disposed) request = requestAnimationFrame(draw)
  }

  const events = new AbortController()
  const { signal } = events
  const relayout = () => {
    // Resizing clears a canvas, and Safari says the window changes whenever its
    // controls come and go.
    if (measure()) resize()
    drawn = ''
    invalidate()
  }
  window.addEventListener('resize', relayout, { signal })
  const sizes = new ResizeObserver(relayout)
  sizes.observe(box)
  sizes.observe(canvases.grid)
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
  const reopen = () => {
    open()
    last = performance.now()
    invalidate()
  }
  bright.addEventListener('change', reopen, { signal })

  const stops = [
    onSettings(reopen),
    on('pulse', ({ color }) => {
      pulse.age = 0
      pulse.color = color === 'red' ? [1, 0, 0] : [1, 1, 1]
      invalidate()
    }),
    on('key', () => {
      energy = Math.min(1, energy + 0.3)
      invalidate()
    }),
    on('replay', () => {
      introTime = 0
      invalidate()
    }),
    on('uncover', () => {
      last = performance.now()
      invalidate()
    })
  ]

  function dispose() {
    if (disposed) return
    disposed = true
    events.abort()
    sizes.disconnect()
    cancelAnimationFrame(request)
    for (const stop of stops) stop()
    delete root.dataset.gpu
    grid?.dispose()
    wordmark?.dispose()
    gpu.dispose()
  }
  void gpu.lost.then(({ reason, message }) => {
    if (reason !== 'destroyed') console.warn('WebGPU device lost:', message)
    dispose()
  })

  invalidate()
  return dispose
}
