import type { Body } from './body'
import { World } from './world'

/** How many stand side by side in a tidy pile, which fits on every phone. */
const ROW = 7

/** Where each block stands in one, from the middle and the floor. */
export const placesOf = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    column: (index % ROW) - (ROW - 1) / 2,
    level: Math.floor(index / ROW)
  }))

/** Fits at every width, and lies still soon. */
const SEED = 259
/** Where they start, which is higher than anyone can see. */
const SKY = -10
const SPEED = 8
/** The room that each needs to turn, sideways and above the one before. */
const APART = 1.4
const ABOVE = 1.9
/** What the opening leaves free between both walls. */
const RIM = 0.4

/** Everything up in the air, on its way down through one wide opening. */
export function dropOf(count: number, width: number, seed = SEED): Body[] {
  let state = seed
  const random = () => {
    state = (state * 16_807) % 2_147_483_647
    return state / 2_147_483_647
  }
  const opening = width - RIM
  // Every other row is half a place to the side, and falls into the gaps.
  const row = Math.floor(opening / APART - 0.5)
  return Array.from({ length: count }, (_, index) => {
    const level = Math.floor(index / row)
    // The last ones spread out, or they would all end up on one side.
    const beside = Math.min(row, count - level * row)
    const space = opening / (beside + 0.5)
    const tilt = random() - 0.5
    const length = Math.sqrt(1 + tilt * tilt)
    return {
      x:
        ((index % row) - (beside - 1) / 2 + (level % 2 ? 0.25 : -0.25)) *
          space +
        (random() - 0.5) * (space - APART),
      y: SKY - (level + random() * 0.3) * ABOVE,
      cos: 1 / length,
      sin: tilt / length,
      vx: 0,
      vy: SPEED,
      spin: (random() - 0.5) * 2,
      away: false
    }
  })
}

export const worldOf = (count: number, width: number, seed = SEED) =>
  new World(dropOf(count, width, seed), width)
