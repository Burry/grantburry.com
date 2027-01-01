import { clamp, mix } from '@/lib/math'

import { LINE_WIDTH, LOGO_WIDTH, WORD_WIDTH } from './letters'

interface Input {
  /** Where the wordmark sits, in CSS pixels. */
  home: { x: number; y: number; width: number }
  dock: { x: number; width: number } | undefined
  stacked: boolean
  /** How far it is folded back into the logo, 0 to 1. */
  folded: number
  /** How much of the intro has played, 0 to 1. */
  grown: number
}

const smooth = (t: number) => t * t * (3 - 2 * t)

/** Scrolling folds the wordmark, over a little more than half a screen. */
export const foldedAt = (scroll: number, viewportHeight: number) =>
  clamp(scroll / (viewportHeight * 0.62))

/**
 * Where the wordmark is, and how much of it is spelled out. Its top stays where
 * it is, because the browser moves the canvas it is drawn on.
 */
export function placeWordmark(input: Input) {
  const { home, dock, stacked, folded, grown } = input
  const full = home.width / (stacked ? WORD_WIDTH : LINE_WIDTH)
  const progress = grown * (1 - clamp(folded * 1.15))
  if (!dock) return { x: home.x, y: home.y, scale: full, progress }
  const t = smooth(folded)
  return {
    x: mix(home.x, dock.x, t),
    y: home.y,
    scale: mix(full, dock.width / LOGO_WIDTH, t),
    progress
  }
}
