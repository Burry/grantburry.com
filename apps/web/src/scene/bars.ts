import type { LetterPose } from '@/wordmark/expand'

/** Must match the array in `wordmark.wgsl`. */
export const MAX_BARS = 40
export const BAR_FLOATS = 12

const DEPTH = 44
const TIP_REACH = 14

export interface Placement {
  /** Top left of the wordmark in the viewport, in CSS pixels. */
  x: number
  y: number
  /** CSS pixels per letter unit. */
  scale: number
}

/**
 * Packs every bar of every letter for the GPU. `flat` runs from the flat logo
 * at 1 to letters with their full depth at 0.
 */
export function packBars(
  poses: readonly LetterPose[],
  { x, y, scale }: Placement,
  flat = 0
) {
  const data = new Float32Array(MAX_BARS * BAR_FLOATS)
  let count = 0
  for (const pose of poses) {
    const left = x + pose.x * scale
    const top = y + pose.y * scale
    const front = pose.lift * scale
    for (const block of pose.blocks) {
      if (count === MAX_BARS) return { data, count }
      data.set(
        [
          left + block.x * scale,
          top + block.y * scale,
          block.w * scale,
          block.h * scale,
          front,
          Math.max(DEPTH * (1 - flat) * scale, 0.5),
          scale,
          pose.tip.heat * (1 - flat),
          left + pose.tip.x * scale,
          top + pose.tip.y * scale,
          front,
          TIP_REACH * scale
        ],
        count * BAR_FLOATS
      )
      count += 1
    }
  }
  return { data, count }
}
