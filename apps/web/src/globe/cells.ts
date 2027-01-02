import { dot, normalize, plus, times, type Vector } from './vector'

/** How often each edge of the icosahedron is divided. */
const DIVISIONS = 64

const T = (1 + Math.sqrt(5)) / 2
const CORNERS = [
  [-1, T, 0],
  [1, T, 0],
  [-1, -T, 0],
  [1, -T, 0],
  [0, -1, T],
  [0, 1, T],
  [0, -1, -T],
  [0, 1, -T],
  [T, 0, -1],
  [T, 0, 1],
  [-T, 0, -1],
  [-T, 0, 1]
] as const satisfies Vector[]
// prettier-ignore
const FACES = [
  [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
  [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
  [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
  [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]
] as const

/** One side of a cell: its two ends, and the cell behind it. */
export interface Side {
  from: Vector
  to: Vector
  beyond: number
}

/**
 * Covers a sphere in hexagons, and the twelve pentagons that it can't do
 * without. They always come in the same order, which the map of the land
 * relies on.
 */
export function createCells() {
  const centers: Vector[] = []
  const shared = new Map<string, number>()
  const triangles: [number, number, number][] = []

  for (const [a, b, c] of FACES) {
    const add = (i: number, j: number, k: number) => {
      const edge = plus(times(CORNERS[a], i), CORNERS[b], j)
      return centers.push(normalize(plus(edge, CORNERS[c], k))) - 1
    }
    /** Faces share their edges, so a cell there may exist already. */
    const share = (i: number, j: number, k: number) => {
      const key = [
        [a, i],
        [b, j],
        [c, k]
      ]
        .filter(([, weight]) => weight !== 0)
        .map((part) => part.join(':'))
        .toSorted()
        .join(',')
      const cell = shared.get(key) ?? add(i, j, k)
      shared.set(key, cell)
      return cell
    }
    const grid = Array.from({ length: DIVISIONS + 1 }, (_row, i) =>
      Array.from({ length: DIVISIONS + 1 - i }, (_cell, j) => {
        const k = DIVISIONS - i - j
        return i && j && k ? add(i, j, k) : share(i, j, k)
      })
    )
    const at = (i: number, j: number) => grid[i]?.[j] ?? 0
    for (let i = 0; i < DIVISIONS; i++) {
      for (let j = 0; j < DIVISIONS - i; j++) {
        triangles.push([at(i, j), at(i + 1, j), at(i, j + 1)])
        if (i + j < DIVISIONS - 1)
          triangles.push([at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)])
      }
    }
  }

  const centerOf = (cell: number): Vector => centers[cell] ?? [0, 0, 0]

  /** The sides of every cell that `wanted` picks. */
  function sides(wanted: (cell: number) => boolean) {
    const found = new Map<number, Side[]>()
    const halves = new Map<number, Vector>()
    const add = (cell: number, side: Side) => {
      const list = found.get(cell)
      if (list) list.push(side)
      else found.set(cell, [side])
    }
    for (const [a, b, c] of triangles) {
      if (!wanted(a) && !wanted(b) && !wanted(c)) continue
      const middle = normalize(
        plus(plus(centerOf(a), centerOf(b)), centerOf(c))
      )
      for (const [one, two] of [
        [a, b],
        [b, c],
        [c, a]
      ] as const) {
        const key = Math.min(one, two) * centers.length + Math.max(one, two)
        const other = halves.get(key)
        if (!other) {
          halves.set(key, middle)
          continue
        }
        if (wanted(one)) add(one, { from: middle, to: other, beyond: two })
        if (wanted(two)) add(two, { from: middle, to: other, beyond: one })
      }
    }
    return found
  }

  /** The cell that a direction points to. */
  function nearest(direction: Vector) {
    let best = 0
    let closest = -1
    // There are 40,000, and anything but a plain loop takes ten times as long.
    for (let cell = 0; cell < centers.length; cell++) {
      const near = dot(centerOf(cell), direction)
      if (near > closest) {
        best = cell
        closest = near
      }
    }
    return best
  }

  return { count: centers.length, centerOf, sides, nearest }
}
