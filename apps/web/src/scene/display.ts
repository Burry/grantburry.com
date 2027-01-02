import type { Gpu } from 'vgpu'

import { createComparison } from '@/lib/changes'
import { openCanvas, pixels } from '@/lib/gpu'

/** Enough for a 6K display. Anything larger gets slightly fewer pixels. */
const MAX_PIXELS = 20_400_000
/** What no display goes below, however slow its GPU, unless it has less. */
const MIN_DENSITY = 2
/** The longest a GPU may take for a frame, in milliseconds. */
const SLOW_FRAME = 22
/** How many frames it times before it decides, and how many of them may be slow. */
const TIMED = 30
const SLOW_ENOUGH = 20
/** It only times one in so many, because the answer takes work as well. */
const EVERY = 4

export interface Canvases {
  grid: HTMLCanvasElement
  wordmark: HTMLCanvasElement
}

const boxOf = (selector: string) =>
  document.querySelector(selector)?.getBoundingClientRect()

/** The two canvases: how large they are, how sharp, and how bright. */
export function createDisplay(
  gpu: Gpu,
  canvases: Canvases,
  onDisplay: () => void,
  signal: AbortSignal
) {
  const root = document.documentElement
  // Where there is room for the logo next to the content.
  const docks = matchMedia('(min-width: 64rem)')
  // As large as the viewport. Unlike `innerWidth`, it stays so in a zoomed page.
  const box = canvases.grid.parentElement ?? root
  const moved = createComparison()
  /** The longest side of a picture that the GPU can draw. */
  const longest = gpu.gpu.limits.maxTextureDimension2D
  let frames = 0
  let timed = 0
  let slow = 0
  let tall = 0

  /**
   * Where things are on the screen. All of it is measured, and nothing comes
   * from `scrollY`, which disagrees while Safari lets the page bounce.
   */
  const find = () => ({
    top: root.getBoundingClientRect().top,
    logo: boxOf('[data-logo]'),
    home: boxOf('[data-wordmark]'),
    dock: docks.matches ? boxOf('[data-dock]') : undefined
  })

  function measure() {
    const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = canvases.grid
    const { top, logo, home = logo } = find()
    // Room under the letters for their depth and their glow.
    const needed = home ? home.bottom - top + 40 + home.height * 0.9 : 40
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
        height: tall,
        // Ordinary displays get four pixels for every one of their own.
        density: Math.min(
          devicePixelRatio < 2 ? devicePixelRatio * 2 : devicePixelRatio,
          longest / Math.max(box.clientWidth, tall)
        )
      }
    }
  }

  let layout = measure()

  /** The canvas scrolls with the page, until its letters are where they dock. */
  function place() {
    const { style } = canvases.wordmark
    const { top, logo, home = logo, dock } = find()
    style.height = `${layout.strip.height}px`
    style.position = dock ? 'sticky' : 'absolute'
    style.top = dock && home ? `${dock.top - (home.top - top)}px` : '0px'
  }

  /** One canvas pixel per device pixel, until that is more than a 6K screen. */
  function native() {
    const { width, height } = layout.reach
    return Math.min(
      devicePixelRatio,
      Math.sqrt(MAX_PIXELS / (width * height)),
      longest / Math.max(width, height)
    )
  }

  let density = native()
  place()
  moved([layout, devicePixelRatio])

  const grid = openCanvas(
    gpu,
    canvases.grid,
    {
      alphaMode: 'opaque',
      size: () => pixels(layout.reach.width, layout.reach.height, density),
      onDisplay
    },
    signal
  )
  const wordmark = openCanvas(
    gpu,
    canvases.wordmark,
    {
      alphaMode: 'premultiplied',
      size: () =>
        pixels(layout.page.width, layout.strip.height, layout.strip.density),
      depth: true,
      msaa: true,
      onDisplay
    },
    signal
  )

  return {
    box,
    grid,
    wordmark,
    find,
    get layout() {
      return layout
    },
    get density() {
      return density
    },

    /**
     * Follows the page. Resizing clears a canvas, and Safari says the window
     * changes whenever its controls come and go, so this compares first, and
     * tells whether there is anything to draw again.
     */
    fit() {
      layout = measure()
      place()
      if (!moved([layout, devicePixelRatio])) return false
      density = native()
      grid.resize()
      wordmark.resize()
      return true
    },

    /**
     * Draws fewer pixels when the GPU can't keep up. The time between frames
     * says nothing about that, because phones that save power skip some.
     */
    async keepUp() {
      const floor = Math.min(MIN_DENSITY, native())
      frames += 1
      if (density <= floor || frames % EVERY > 0) return
      const start = performance.now()
      await gpu.gpu.queue.onSubmittedWorkDone()
      if (signal.aborted) return
      timed += 1
      if (performance.now() - start > SLOW_FRAME) slow += 1
      if (timed < TIMED) return
      if (slow >= SLOW_ENOUGH) {
        density = Math.max(floor, density * 0.85)
        grid.resize()
      }
      timed = 0
      slow = 0
    }
  }
}
