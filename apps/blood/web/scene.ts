import { HDR_PEAK } from '@workspace/ui/lib/hdr'
import { frame, init, type Surface, surface } from 'vgpu'

import { getSettings, onSettings } from '@/lib/settings'
import { on } from '@/lib/signals'
import { createScene } from '@/scene/scene'

import wasm from '../target/scene.wasm?url'

/** These four must match `scene/scene.blood`. */
const PAGE_FLOATS = 25
const HEAD_FLOATS = 16
const MAX_BARS = 40
const BAR_FLOATS = 12
const EVENT = { pulse: 0, key: 1, replay: 2, wake: 3, redraw: 4 } as const

/** Enough for a 6K display. Anything larger gets slightly fewer pixels. */
const MAX_PIXELS = 20_400_000
/** What no display goes below, however slow its GPU, unless it has less. */
const MIN_DENSITY = 2
/** The longest a GPU may take for a frame, in milliseconds. */
const SLOW_FRAME = 22
/** How many frames in a row have to take that long. */
const SLOW_FRAMES = 40
/** `STACKED` in wordmark/letters.blood is the same. */
const STACKED = '(max-width: 47.99rem) and (orientation: portrait)'

interface Exports {
  memory: WebAssembly.Memory
  __wasm_call_ctors: () => void
  blood_alloc: (size: number, align: number) => number
  scene_new: (settled: number) => bigint
  scene_event: (scene: bigint, kind: number) => void
  scene_frame: (
    scene: bigint,
    page: number,
    pageLength: number,
    out: number,
    outLength: number
  ) => bigint
}

/** The numbers behind a frame, which Blood works out. */
async function openStage(settled: () => boolean) {
  const { instance } = await WebAssembly.instantiateStreaming(fetch(wasm))
  const blood = instance.exports as unknown as Exports
  blood.__wasm_call_ctors()
  const outLength = HEAD_FLOATS + MAX_BARS * BAR_FLOATS
  const page = blood.blood_alloc(PAGE_FLOATS * 8, 8)
  const out = blood.blood_alloc(outLength * 4, 4)
  let stage: bigint | undefined
  return {
    event(kind: keyof typeof EVENT) {
      if (stage !== undefined) blood.scene_event(stage, EVENT[kind])
    },
    frame(input: readonly number[]) {
      stage ??= blood.scene_new(settled() ? 1 : 0)
      // Blood's memory can move whenever it grows.
      new Float64Array(blood.memory.buffer, page, PAGE_FLOATS).set(input)
      const count = Number(
        blood.scene_frame(stage, page, PAGE_FLOATS, out, outLength)
      )
      const all = new Float32Array(blood.memory.buffer, out, outLength)
      return {
        head: Array.from(all.subarray(0, HEAD_FLOATS)),
        bars: { data: all.slice(HEAD_FLOATS), count }
      }
    }
  }
}

interface Canvases {
  grid: HTMLCanvasElement
  letters: HTMLCanvasElement
}

interface SceneOptions {
  /** Skip straight to the finished wordmark. */
  settled: () => boolean
  /** Also run on software renderers, which draw a few frames a second. */
  force: boolean
}

/** Starts the scene. Says whether this machine has a GPU for it. */
export async function mountScene(
  canvases: Canvases,
  { settled, force }: SceneOptions
) {
  const root = document.documentElement
  const adapter = await navigator.gpu?.requestAdapter()
  if (!adapter || (adapter.info.isFallbackAdapter && !force)) return false

  const [gpu, stage] = await Promise.all([
    init({ powerPreference: 'high-performance' }),
    openStage(() => settled() || !getSettings().motion)
  ])
  const scene = createScene(gpu)
  const bright = matchMedia('(dynamic-range: high)')
  const stacked = matchMedia(STACKED)
  const docks = matchMedia('(min-width: 64rem)')
  const find = (selector: string) => document.querySelector(selector)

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
    const home = find('[data-wordmark], [data-logo]')?.getBoundingClientRect()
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
    const { style } = canvases.letters
    style.height = `${strip.height}px`
    // The canvas scrolls with the page, until its letters are where they dock.
    const dock = docks.matches
      ? find('[data-dock]')?.getBoundingClientRect()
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
    wordmark = surface(gpu, canvases.letters, {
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
    stage.event('redraw')
    return { grid, wordmark }
  }

  measure()
  const first = open()
  await scene.compile(first.grid, first.wordmark)

  let disposed = false
  let request = 0
  let slow = 0
  let shifted = ''
  const pointer = { x: width / 2, y: height / 2, seen: false }
  let color: [number, number, number] = [1, 1, 1]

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

  const seat = (rect?: DOMRect, y = rect?.y ?? 0) =>
    rect ? [1, rect.x, y, rect.width] : [0, 0, 0, 0]

  function draw(now: number) {
    request = 0
    if (disposed || !grid || !wordmark || 'covered' in root.dataset) return
    const { motion } = getSettings()
    // The browser scrolls the canvas of the letters, which keeps them together
    // with the page whatever the frame rate. All positions come from the same
    // measurement and none from `scrollY`, which goes below zero when Safari
    // lets the page bounce.
    const top = canvases.letters.getBoundingClientRect().top
    const above = root.getBoundingClientRect().top
    const home = find('[data-wordmark]')?.getBoundingClientRect()
    const dock = docks.matches
      ? find('[data-dock]')?.getBoundingClientRect()
      : undefined
    const { head, bars } = stage.frame([
      now,
      Number(motion),
      Number(force),
      width,
      height,
      peak,
      scrollY,
      pointer.x,
      pointer.y,
      Number(pointer.seen),
      Number(stacked.matches),
      top,
      strip.height,
      ...seat(find('[data-logo]')?.getBoundingClientRect()),
      ...seat(home, home ? top + home.y - above : 0),
      ...seat(dock)
    ])
    const [time = 0, eyeX = 0, eyeY = 0, far = 0, brightness = 0, pull = 0] =
      head
    const [energy = 0, travel = 0, twist = 0, age = 0, glow = 1] = head.slice(6)
    const [swayX = 0, swayY = 0, moved = 0, folded = -1] = head.slice(11)

    // The blocks in the page look from the same place as the scene.
    if (shifted !== (shifted = `${swayX} ${swayY}`)) {
      const slabs = document.querySelector<HTMLElement>('[data-slabs]')
      slabs?.style.setProperty('--eye-x', `${swayX}px`)
      slabs?.style.setProperty('--eye-y', `${swayY}px`)
    }
    if (folded >= 0) {
      const docked = folded >= 1 ? 'yes' : 'no'
      if (root.dataset.docked !== docked) root.dataset.docked = docked
    }

    const view = {
      time,
      width,
      height,
      eye: { x: eyeX, y: eyeY, z: far },
      brightness,
      pointer: { x: pointer.x, y: pointer.y, pull },
      energy,
      travel,
      twist,
      pulse: { x: width / 2, y: height, z: 0, age, color },
      peak
    }
    const targets = { grid, wordmark }
    frame(gpu, (encoder) => {
      const corridor = { ...view, peak: glow }
      scene.grid(encoder, targets.grid, corridor, { ...reach, density })
      if (!moved) return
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
    stage.event('redraw')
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
  const wake = () => {
    stage.event('wake')
    invalidate()
  }
  const reopen = () => {
    open()
    wake()
  }
  bright.addEventListener('change', reopen, { signal })

  const stops = [
    onSettings(reopen),
    on('pulse', (pulse) => {
      color = pulse.color === 'red' ? [1, 0, 0] : [1, 1, 1]
      stage.event('pulse')
      invalidate()
    }),
    on('key', () => {
      stage.event('key')
      invalidate()
    }),
    on('replay', () => {
      stage.event('replay')
      invalidate()
    }),
    on('uncover', wake)
  ]
  void gpu.lost.then(({ reason, message }) => {
    if (reason !== 'destroyed') console.warn('WebGPU device lost:', message)
    disposed = true
    events.abort()
    sizes.disconnect()
    cancelAnimationFrame(request)
    for (const stop of stops) stop()
    delete root.dataset.gpu
  })

  invalidate()
  return true
}
