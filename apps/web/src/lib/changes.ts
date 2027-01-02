const rounded = (_key: string, value: unknown) =>
  typeof value === 'number' ? Math.round(value * 1000) / 1000 : value

/** Tells whether something differs from last time, by more than a rounding error. */
export function createComparison() {
  let last: string | undefined
  return (now: unknown) => {
    const before = last
    last = JSON.stringify(now, rounded)
    return last !== before
  }
}
