import { HDR_PEAK } from '@workspace/ui/lib/hdr'
import { type Gpu, type Surface, surface } from 'vgpu'

/** Enough for a 6K display. Anything larger gets slightly fewer pixels. */
const MAX_PIXELS = 20_400_000
/** What no display goes below, however slow its GPU, unless it has less. */
const MIN_DENSITY = 2
/** The longest a GPU may take for a frame, in milliseconds. */
const SLOW_FRAME = 22
/** How many frames in a row have to take that long. */
const SLOW_FRAMES = 40

export const BRIGHT = '(dynamic-range: high)'
/** Where there is room for the logo next to the content. */
export const DOCKS = '(min-width: 64rem)'

export interface Canvases {
  grid: HTMLCanvasElement
  wordmark: HTMLCanvasElement
}

export const boxOf = (selector: string) =>
  document.querySelector(selector)?.getBoundingClientRect()

const pixels = (width: number, height: number, density: number) =>
  [width, height].map((side) => Math.max(1, Math.round(side * density))) as [
    number,
    number
  ]

/** The two canvases: how large they are, how sharp, and how bright. */
export function createDisplay(gpu: Gpu, canvases: Canvases) {
  const root = document.documentElement
  const bright = matchMedia(BRIGHT)
  const docks = matchMedia(DOCKS)
  // As large as the viewport. Unlike `innerWidth`, it stays so in a zoomed page.
  const box = canvases.grid.parentElement ?? root
  let slow = 0
  let tall = 0
  let closed = false

  const measure = () => {
    const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = canvases.grid
    const home = boxOf('[data-wordmark], [data-logo]')
    const above = root.getBoundingClientRect().top
    // Room under the letters for their depth and their glow.
    const room = 40 + (home?.height ?? 0) * 0.9
    const needed = (home ? home.bottom - above : 0) + room
    // This comes out a hair different at every scroll position.
    if (Math.abs(needed - tall) >= 1) tall = Math.ceil(needed)
    return {
      page: { width: box.clientWidth, height: box.clientHeight },
      /** What the corridor's canvas shows. It may reach past the page. */
      reach: {
        x: offsetLeft,
        y: offsetTop,
        width: offsetWidth,
        height: offsetHeight
      },
      /** The top of the page, which has the letters. */
      strip: {
        top: 0,
        height: tall,
        // Ordinary displays get four pixels for every one of their own.
        density: devicePixelRatio < 2 ? devicePixelRatio * 2 : devicePixelRatio
      },
      ratio: devicePixelRatio
    }
  }
  let now = measure()

  /** One canvas pixel per device pixel, until that is more than a 6K screen. */
  const native = () =>
    Math.min(
      now.ratio,
      Math.sqrt(MAX_PIXELS / (now.reach.width * now.reach.height))
    )
  let density = native()

  const gridSize = () => pixels(now.reach.width, now.reach.height, density)
  const wordmarkSize = () =>
    pixels(now.page.width, now.strip.height, now.strip.density)

  /** The canvas scrolls with the page, until its letters are where they dock. */
  function place() {
    const { style } = canvases.wordmark
    const home = boxOf('[data-wordmark], [data-logo]')
    const dock = docks.matches ? boxOf('[data-dock]') : undefined
    const above = root.getBoundingClientRect().top
    style.height = `${now.strip.height}px`
    style.position = dock ? 'sticky' : 'absolute'
    style.top = dock && home ? `${dock.top - (home.top - above)}px` : '0px'
  }

  function start(
    canvas: HTMLCanvasElement,
    alphaMode: GPUCanvasAlphaMode,
    size: [number, number],
    options: { depth?: boolean; msaa?: boolean } = {}
  ) {
    const hdr = bright.matches
    // Half floats can go past white. Without HDR they only cost bandwidth.
    const format = hdr
      ? 'rgba16float'
      : navigator.gpu.getPreferredCanvasFormat()
    const started = surface(gpu, canvas, {
      ...options,
      format,
      alphaMode,
      autoResize: false,
      size
    })
    if (hdr)
      started.context.configure({
        device: gpu.gpu,
        format,
        colorSpace: 'srgb',
        alphaMode,
        toneMapping: { mode: 'extended' }
      })
    return started
  }
  const open = (): { grid: Surface; wordmark: Surface } => ({
    grid: start(canvases.grid, 'opaque', gridSize()),
    wordmark: start(canvases.wordmark, 'premultiplied', wordmarkSize(), {
      depth: true,
      msaa: true
    })
  })

  place()
  let surfaces = open()
  const close = () => {
    surfaces.grid.dispose()
    surfaces.wordmark.dispose()
  }

  return {
    box,
    get page() {
      return now.page
    },
    get reach() {
      return now.reach
    },
    get strip() {
      return now.strip
    },
    get density() {
      return density
    },
    /** The brightest it can show, where 1 is white. */
    get peak() {
      return bright.matches ? HDR_PEAK : 1
    },
    get grid() {
      return surfaces.grid
    },
    get wordmark() {
      return surfaces.wordmark
    },

    /** Starts over, for a display that can show more or less than before. */
    open() {
      close()
      surfaces = open()
    },

    /**
     * Follows the page. Resizing clears a canvas, and Safari says the window
     * changes whenever its controls come and go, so this compares first.
     */
    fit() {
      const before = JSON.stringify(now)
      now = measure()
      place()
      if (JSON.stringify(now) === before) return
      density = native()
      surfaces.grid.resize(gridSize())
      surfaces.wordmark.resize(wordmarkSize())
    },

    /**
     * Draws fewer pixels when the GPU can't keep up. The time between frames
     * says nothing about that, because phones that save power skip some.
     */
    async keepUp() {
      const start = performance.now()
      await gpu.gpu.queue.onSubmittedWorkDone()
      slow = performance.now() - start > SLOW_FRAME ? slow + 1 : 0
      const floor = Math.min(MIN_DENSITY, native())
      if (closed || slow < SLOW_FRAMES || density <= floor) return
      density = Math.max(floor, density * 0.85)
      slow = 0
      surfaces.grid.resize(gridSize())
    },

    dispose() {
      closed = true
      close()
    }
  }
}
