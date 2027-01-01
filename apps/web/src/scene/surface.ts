import { HDR_PEAK } from '@workspace/ui/lib/hdr'
import { type Gpu, type Surface, surface } from 'vgpu'

export const BRIGHT = '(dynamic-range: high)'

/** The brightest the display can show, where 1 is white. */
export const peak = () => (matchMedia(BRIGHT).matches ? HDR_PEAK : 1)

/** Software renderers draw a few frames a second, so they only count by force. */
export async function hasGpu(force: boolean) {
  const adapter = await navigator.gpu?.requestAdapter()
  return Boolean(adapter && (force || !adapter.info.isFallbackAdapter))
}

export const pixels = (width: number, height: number, density: number) =>
  [width, height].map((side) => Math.max(1, Math.round(side * density))) as [
    number,
    number
  ]

interface Options {
  alphaMode: GPUCanvasAlphaMode
  size: [number, number]
  depth?: boolean
  msaa?: boolean
}

/** A canvas to draw on, which goes past white where the display can. */
export function openSurface(
  gpu: Gpu,
  canvas: HTMLCanvasElement,
  options: Options
): Surface {
  const hdr = matchMedia(BRIGHT).matches
  // Half floats can go past white. Without HDR they only cost bandwidth.
  const format = hdr ? 'rgba16float' : navigator.gpu.getPreferredCanvasFormat()
  const opened = surface(gpu, canvas, { ...options, format, autoResize: false })
  if (hdr)
    opened.context.configure({
      device: gpu.gpu,
      format,
      colorSpace: 'srgb',
      alphaMode: options.alphaMode,
      toneMapping: { mode: 'extended' }
    })
  return opened
}
