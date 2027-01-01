import { LINE_WIDTH, LOGO_WIDTH, WORD_WIDTH } from './letters'

interface Input {
  /** Where the wordmark sits in the page, in CSS pixels. */
  home: { x: number; y: number; width: number }
  /** Where the gb logo docks in the viewport, if it does. */
  dock: { x: number; y: number; width: number } | undefined
  stacked: boolean
  scroll: number
  /** How far it is folded back into the logo, 0 to 1. */
  folded: number
  /** How much of the intro has played, 0 to 1. */
  grown: number
}

const clamp = (value: number) => Math.min(1, Math.max(0, value))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (t: number) => t * t * (3 - 2 * t)

/** Scrolling folds the wordmark, over a little more than half a screen. */
export const foldedAt = (scroll: number, viewportHeight: number) =>
  clamp(scroll / (viewportHeight * 0.62))

/**
 * Where the wordmark is and how much of it is spelled out. It folds back into
 * the gb logo, which docks in the corner when there is room for it and
 * otherwise leaves with the page.
 */
export function placeWordmark(input: Input) {
  const { home, dock, stacked, scroll, folded, grown } = input
  const full = home.width / (stacked ? WORD_WIDTH : LINE_WIDTH)
  const progress = grown * (1 - clamp(folded * 1.15))
  if (!dock) {
    return { x: home.x, y: home.y - scroll, scale: full, progress }
  }
  const t = smooth(folded)
  return {
    x: mix(home.x, dock.x, t),
    y: mix(home.y, dock.y, t),
    scale: mix(full, dock.width / LOGO_WIDTH, t),
    progress
  }
}
