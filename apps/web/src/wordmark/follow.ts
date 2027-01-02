const PULL = 16
/** Close enough to stop. Far less than a pixel. */
const REST = 0.0005

/**
 * Follows a value like a spring that doesn't bounce. Browsers report the scroll
 * position unevenly, and letters that are tied to it would stutter.
 */
export function createFollower() {
  let value: number | undefined
  let speed = 0

  return {
    jump(to: number) {
      speed = 0
      return (value = to)
    },
    /** Gets closer for `dt` seconds. */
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
