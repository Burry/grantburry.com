/** How often each edge of the icosahedron is divided. */
const DIVISIONS = 64

export type Vector = readonly [x: number, y: number, z: number]

const T = (1 + Math.sqrt(5)) / 2
const CORNERS: readonly Vector[] = [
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
]
// prettier-ignore
const FACES = [
  [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
  [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
  [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
  [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]
] as const

const normalize = ([x, y, z]: Vector): Vector => {
  const length = Math.hypot(x, y, z)
  return [x / length, y / length, z / length]
}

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

  for (const face of FACES) {
    const [a, b, c] = face.map((corner) => CORNERS[corner]) as [
      Vector,
      Vector,
      Vector
    ]
    const add = (i: number, j: number, k: number) =>
      centers.push(
        normalize([
          a[0] * i + b[0] * j + c[0] * k,
          a[1] * i + b[1] * j + c[1] * k,
          a[2] * i + b[2] * j + c[2] * k
        ])
      ) - 1
    /** Faces share their edges, so a cell there may exist already. */
    const share = (...weights: [number, number, number]) => {
      const key = face
        .map((corner, index) => `${corner}:${weights[index]}`)
        .filter((part) => !part.endsWith(':0'))
        .sort()
        .join()
      const cell = shared.get(key) ?? add(...weights)
      shared.set(key, cell)
      return cell
    }
    const grid = Array.from({ length: DIVISIONS + 1 }, (_, i) =>
      Array.from({ length: DIVISIONS + 1 - i }, (_, j) => {
        const k = DIVISIONS - i - j
        return i && j && k ? add(i, j, k) : share(i, j, k)
      })
    )
    const at = (i: number, j: number) => grid[i]?.[j] ?? 0
    for (let i = 0; i < DIVISIONS; i++)
      for (let j = 0; j < DIVISIONS - i; j++) {
        triangles.push([at(i, j), at(i + 1, j), at(i, j + 1)])
        if (i + j < DIVISIONS - 1)
          triangles.push([at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)])
      }
  }

  const center = (cell: number): Vector => centers[cell] ?? [0, 0, 0]
  function between(a: number, b: number, c: number) {
    const [p, q, r] = [center(a), center(b), center(c)]
    return normalize([
      p[0] + q[0] + r[0],
      p[1] + q[1] + r[1],
      p[2] + q[2] + r[2]
    ])
  }

  /** The sides of every cell that `wanted` picks. */
  function sides(wanted: (cell: number) => boolean) {
    const found = new Map<number, Side[]>()
    const halves = new Map<number, Vector>()
    const add = (cell: number, side: Side) => {
      const list = found.get(cell)
      if (list) list.push(side)
      else found.set(cell, [side])
    }
    for (const triangle of triangles) {
      const [a, b, c] = triangle
      if (!wanted(a) && !wanted(b) && !wanted(c)) continue
      const middle = between(a, b, c)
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
  function nearest([x, y, z]: Vector) {
    let best = 0
    let closest = -1
    for (const [cell, [a, b, c]] of centers.entries()) {
      const dot = a * x + b * y + c * z
      if (dot > closest) [best, closest] = [cell, dot]
    }
    return best
  }

  return { centers, sides, nearest }
}

const RADIANS = Math.PI / 180

/** Points to a place from the middle of the earth. North is up. */
export function towards([lat, lon]: readonly [number, number]): Vector {
  const ring = Math.cos(lat * RADIANS)
  return [
    ring * Math.sin(lon * RADIANS),
    Math.sin(lat * RADIANS),
    ring * Math.cos(lon * RADIANS)
  ]
}
