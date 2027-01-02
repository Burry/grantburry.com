export const clamp = (value: number, from = 0, to = 1) =>
  Math.min(Math.max(value, from), to)

export const mix = (from: number, to: number, amount: number) =>
  from + (to - from) * amount

/** Starts and ends slowly, for a `t` from 0 to 1. */
export const smooth = (t: number) => t * t * (3 - 2 * t)

/** Gets closer to a value, by the same amount at any frame rate. */
export const damp = (from: number, to: number, rate: number, dt: number) =>
  to + (from - to) * Math.exp(-rate * dt)

/** From the screen to the eye that everything is drawn for. `--eye` in CSS. */
export const eyeDistance = (width: number, height: number) =>
  Math.max(width, height) * 0.75
