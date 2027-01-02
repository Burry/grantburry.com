export type Vector = readonly [x: number, y: number, z: number]

/** So many of them in a degree. */
export const RADIANS = Math.PI / 180

export const times = ([x, y, z]: Vector, by: number): Vector => [
  x * by,
  y * by,
  z * by
]
/** One of `a` and so many of `b`. */
export const plus = (a: Vector, b: Vector, by = 1): Vector => [
  a[0] + b[0] * by,
  a[1] + b[1] * by,
  a[2] + b[2] * by
]
export const dot = (a: Vector, b: Vector) =>
  a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

export const normalize = ([x, y, z]: Vector): Vector => {
  const length = Math.hypot(x, y, z)
  return [x / length, y / length, z / length]
}

/** Points to a place from the middle of the earth. North is up. */
export function towards([lat, lon]: readonly [number, number]): Vector {
  const ring = Math.cos(lat * RADIANS)
  return [
    ring * Math.sin(lon * RADIANS),
    Math.sin(lat * RADIANS),
    ring * Math.cos(lon * RADIANS)
  ]
}
