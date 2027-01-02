export interface Body {
  x: number
  y: number
  /** The way it is turned. */
  cos: number
  sin: number
  vx: number
  vy: number
  spin: number
  /** Takes no part, until it is its turn to fall. */
  away: boolean
}

export type Vector = readonly [x: number, y: number]

/** How long a step takes, in seconds. */
export const STEP = 1 / 120
/** From the middle of a block to its sides. */
export const HALF = 0.5

/** Clockwise from the top left, as long as the body is upright. */
export const corner = (body: Body, index: number): Vector => {
  const cos = body.cos * HALF
  const sin = body.sin * HALF
  const sx = index === 1 || index === 2 ? 1 : -1
  const sy = index > 1 ? 1 : -1
  return [body.x + sx * cos - sy * sin, body.y + sx * sin + sy * cos]
}

/**
 * The quarter turn closest to how a body lies, as its cosine and sine. A square
 * looks the same after any of them.
 */
export const quarterOf = ({ cos, sin }: Body): Vector =>
  Math.abs(cos) > Math.abs(sin) ? [Math.sign(cos), 0] : [0, Math.sign(sin)]

/** How a turn looks once such a quarter is taken off again. */
export const without = ({ cos, sin }: Body, [along, down]: Vector): Vector => [
  cos * along + sin * down,
  sin * along - cos * down
]

export const cornersOf = (body: Body) =>
  [0, 1, 2, 3].map((index) => corner(body, index))
