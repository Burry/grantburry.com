export const clamp = (value: number) => Math.min(1, Math.max(0, value))

export const mix = (from: number, to: number, amount: number) =>
  from + (to - from) * amount

/** Gets closer to a value, by the same amount at any frame rate. */
export const damp = (from: number, to: number, rate: number, dt: number) =>
  to + (from - to) * Math.exp(-rate * dt)
