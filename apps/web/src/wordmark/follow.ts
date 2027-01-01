/** How quickly the letters catch up. They take about half a second at most. */
const PULL = 16
/** Close enough to stop. Far less than a pixel. */
const REST = 0.0005

/**
 * Follows a value without ever jumping to it, like a spring that doesn't
 * bounce. A flick scrolls past the whole fold of the wordmark in a handful of
 * frames, and browsers report the position of the page unevenly on top of that.
 * Tied to the scroll position itself, the letters would stutter.
 */
export function createFollower() {
  let value: number | undefined
  let speed = 0

  return {
    /** Goes there at once. */
    jump(to: number) {
      speed = 0
      return (value = to)
    },
    /** Gets closer for `dt` seconds, and returns where it is then. */
    step(to: number, dt: number) {
      if (value === undefined) return this.jump(to)
      const gap = value - to
      const pull = (speed + PULL * gap) * dt
      const left = Math.exp(-PULL * dt)
      value = to + (gap + pull) * left
      speed = (speed - PULL * pull) * left
      const settled = Math.abs(value - to) < REST && Math.abs(speed) < REST * 20
      return settled ? this.jump(to) : value
    }
  }
}
