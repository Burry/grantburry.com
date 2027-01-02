import { HDR_PEAK } from '@workspace/ui/lib/hdr'
import { type Gpu, init, surface } from 'vgpu'

import { onEnd } from './island'
import { BRIGHT, onDensity } from './media'

/** `?software` also runs on software renderers, at a few frames a second. */
export const SOFTWARE = new URLSearchParams(location.search).has('software')

/** How long the browser gets to replace a lost GPU, in milliseconds. */
const RECOVERY = 5000
/** With more losses than this, drawing is probably what breaks it. */
const MOST_LOSSES = 4
let losses = 0

/**
 * Starts what draws on the GPU, unless this machine has none. It gets a signal
 * of its own, because a GPU can get lost at any time. When there may be another
 * one, `onLost` can start over.
 */
export async function withGpu<T>(
  start: (gpu: Gpu, signal: AbortSignal) => Promise<T>,
  onLost: () => void,
  signal: AbortSignal
) {
  // TypeScript thinks that every browser has one.
  const gpus = navigator.gpu as GPU | undefined
  const adapter =
    losses > MOST_LOSSES ? undefined : await gpus?.requestAdapter()
  if (!adapter || (adapter.info.isFallbackAdapter && !SOFTWARE)) return

  const gpu = await init({ powerPreference: 'high-performance' })
  const life = new AbortController()
  const end = () => {
    life.abort()
    gpu.dispose()
  }
  onEnd(signal, end)
  void gpu.lost.then(({ reason, message }) => {
    end()
    if (reason === 'destroyed') return
    console.warn('The GPU was lost:', message)
    losses += 1
    setTimeout(onLost, RECOVERY)
  })
  try {
    return life.signal.aborted ? undefined : await start(gpu, life.signal)
  } catch (error) {
    end()
    throw error
  }
}

type Size = [width: number, height: number]

/** How many pixels a canvas gets, for its size on the page. */
export const pixels = (
  width: number,
  height: number,
  density: number
): Size => [
  Math.max(1, Math.round(width * density)),
  Math.max(1, Math.round(height * density))
]

interface Options {
  alphaMode: GPUCanvasAlphaMode
  /** In pixels of the canvas. */
  size: () => Size
  depth?: boolean
  msaa?: boolean
  /** It is on another display, or that changed, and everything has to adapt. */
  onDisplay: () => void
}

/** A canvas to draw on, which goes past white for as long as the display can. */
export function openCanvas(
  gpu: Gpu,
  canvas: HTMLCanvasElement,
  { size, onDisplay, ...options }: Options,
  signal: AbortSignal
) {
  const bright = matchMedia(BRIGHT)

  function open() {
    // Half floats can go past white. Without HDR they only cost bandwidth.
    const format = bright.matches
      ? 'rgba16float'
      : navigator.gpu.getPreferredCanvasFormat()
    const opened = surface(gpu, canvas, {
      ...options,
      size: size(),
      format,
      autoResize: false
    })
    if (bright.matches) {
      opened.context.configure({
        device: gpu.gpu,
        format,
        alphaMode: options.alphaMode,
        toneMapping: { mode: 'extended' }
      })
    }
    return opened
  }

  let opened = open()
  let fits = true
  const reopen = () => {
    opened.dispose()
    opened = open()
    onDisplay()
  }
  bright.addEventListener('change', reopen, { signal })
  onDensity(onDisplay, signal)

  return {
    /** Where the next frame goes. */
    get surface() {
      // Resizing clears it, so that has to wait until it is drawn again.
      if (!fits) opened.resize(size())
      fits = true
      return opened
    },
    /** The brightest the display can show, where 1 is white. */
    get peak() {
      return bright.matches ? HDR_PEAK : 1
    },
    /** Takes the new size in the next frame. */
    resize() {
      fits = false
    }
  }
}
