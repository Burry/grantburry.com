import { type Body, STEP, World } from './world'

/**
 * The rows of a pile, from the bottom up, each shorter than the one under it.
 * A full triangle has too many places for most numbers, but leaving out the one
 * row that is as long as what is too many always works.
 */
export function rowsOf(count: number) {
  const base = Math.ceil((Math.sqrt(8 * count + 1) - 1) / 2)
  const spare = (base * (base + 1)) / 2 - count
  return Array.from({ length: base }, (_, index) => base - index).filter(
    (row) => row !== spare
  )
}

/** Where each block stands in a tidy pile, from the middle and the floor. */
export const placesOf = (count: number) =>
  rowsOf(count).flatMap((row, level) =>
    Array.from({ length: row }, (_, index) => ({
      column: index - (row - 1) / 2,
      level
    }))
  )

/** From one row to the next, in seconds. */
const LATER = 0.3

/** What a drop depends on. The same plan always ends in the same pile. */
export interface Plan {
  /** Picked from a few hundred, for the best triangle with the best layers. */
  seed: number
  /** How far apart the blocks of a row are, in blocks. */
  apart: number
  /** Where they start, which is higher than anyone can see. */
  sky: number
}

/** With room on both sides, and with walls that hold it together. */
export const WIDE: Plan = { seed: 2845, apart: 1.05, sky: -11 }
export const NARROW: Plan = { seed: 1044, apart: 0.95, sky: -14 }
export const planFor = (width: number) => (width < 13 ? NARROW : WIDE)

export interface Drop {
  bodies: Body[]
  /** When each one lets go, in steps. */
  starts: number[]
}

/** Blocks over the places they are meant for, if nothing got in their way. */
export function dropOf(count: number, { seed, apart, sky }: Plan): Drop {
  let state = seed
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647
  const places = placesOf(count)
  return {
    bodies: places.map(({ column }) => {
      const tilt = (random() - 0.5) * 1.1
      const length = Math.sqrt(1 + tilt * tilt)
      return {
        x: column * apart + (random() - 0.5) * 0.3,
        y: sky,
        cos: 1 / length,
        sin: tilt / length,
        vx: 0,
        vy: 0,
        spin: (random() - 0.5) * 3,
        away: true
      }
    }),
    starts: places.map(({ level }) =>
      Math.round(((level + random()) * LATER) / STEP)
    )
  }
}

/** Where everything ends up, without the time it takes. */
export function restOf(count: number, width: number) {
  const { bodies, starts } = dropOf(count, planFor(width))
  const world = new World(bodies, width)
  const last = Math.max(...starts)
  for (let step = 0; step < 3000 && !(step > last && world.resting); step++) {
    for (const [index, body] of bodies.entries())
      if (step >= (starts[index] ?? 0)) body.away = false
    world.step()
  }
  return world
}
