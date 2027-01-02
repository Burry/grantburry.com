import type { Body } from './body'
import { World } from './world'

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

/** How far a row starts above the one before, which keeps them apart. */
const GAP = 2.2
const SPEED = 8

/** What a drop depends on. The same plan always ends in the same pile. */
export interface Plan {
  /** Picked from a few thousand, for the best triangle with the best layers. */
  seed: number
  /** How far apart the blocks of a row are, in blocks. */
  apart: number
  /** Where they start, which is higher than anyone can see. */
  sky: number
}

/** With room on both sides, and with walls that hold it together. */
export const WIDE: Plan = { seed: 166, apart: 1.15, sky: -13.5 }
export const NARROW: Plan = { seed: 1270, apart: 1, sky: -19 }
export const planFor = (width: number) => (width < 13 ? NARROW : WIDE)

/** Everything up in the air, and on its way down. */
export function dropOf(count: number, { seed, apart, sky }: Plan): Body[] {
  let state = seed
  const random = () => {
    state = (state * 16_807) % 2_147_483_647
    return state / 2_147_483_647
  }
  return placesOf(count).map(({ column, level }) => {
    const tilt = (random() - 0.5) * 1.1
    const length = Math.sqrt(1 + tilt * tilt)
    return {
      x: column * apart + (random() - 0.5) * 0.3,
      y: sky - (level + random() * 0.6) * GAP,
      cos: 1 / length,
      sin: tilt / length,
      vx: 0,
      vy: SPEED,
      spin: (random() - 0.5) * 3,
      away: false
    }
  })
}

/** Where everything ends up, without the time it takes. */
export function restOf(count: number, width: number) {
  const world = new World(dropOf(count, planFor(width)), width)
  for (let step = 0; step < 3000 && !world.resting; step++) world.step()
  return world
}
