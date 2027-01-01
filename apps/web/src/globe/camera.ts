import { towards, type Vector } from './cells'

/** Half the height of the picture, as seen from a distance of one. */
const FOCAL = 3.7
const NEAR = 0.05
const FAR = 12
const RADIANS = Math.PI / 180

export interface Pose {
  lat: number
  lon: number
  /** What it turns around: 0 is the middle of the earth, and 1 its surface. */
  rise: number
  /** In degrees. More of it brings the horizon into view. */
  tilt: number
  /** How much fits in the picture from its middle to an edge. 1 is the earth. */
  reach: number
}

const add = (a: Vector, b: Vector, by: number): Vector => [
  a[0] + b[0] * by,
  a[1] + b[1] * by,
  a[2] + b[2] * by
]
export const dot = (a: Vector, b: Vector) =>
  a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

/** Looks at the earth, which has a radius of one, in a picture of this size. */
export function createCamera(pose: Pose, width: number, height: number) {
  const { lat, lon, rise, tilt, reach } = pose
  const out = towards([lat, lon])
  const right = towards([0, lon + 90])
  const north = towards([lat + 90, lon])
  const [sin, cos] = [Math.sin(tilt * RADIANS), Math.cos(tilt * RADIANS)]
  const back = add([0, 0, 0], out, cos)
  const behind = add(back, north, -sin)
  const up = add(add([0, 0, 0], north, cos), out, sin)

  const aspect = width / height
  const distance = (FOCAL * reach) / Math.min(1, aspect)
  const eye = add(add([0, 0, 0], out, rise), behind, distance)
  const depth = FAR / (NEAR - FAR)
  const rows = [right, up, behind].map((axis) => ({
    axis,
    shift: -dot(axis, eye)
  }))
  const [x, y, z] = rows as [
    (typeof rows)[0],
    (typeof rows)[0],
    (typeof rows)[0]
  ]
  const column = (index: 0 | 1 | 2) => [
    (x.axis[index] * FOCAL) / aspect,
    y.axis[index] * FOCAL,
    z.axis[index] * depth,
    -z.axis[index]
  ]

  return {
    eye,
    /** From the left, over the shoulder of the viewer. */
    light: add(add(add([0, 0, 0], right, -0.72), up, -0.28), behind, 0.64),
    /** Degrees that one pixel in the middle of the picture covers. */
    pixel: ((distance + Math.min(0, rise - 1)) * 2) / FOCAL / height / RADIANS,
    matrix: [
      ...column(0),
      ...column(1),
      ...column(2),
      (x.shift * FOCAL) / aspect,
      y.shift * FOCAL,
      (z.shift + NEAR) * depth,
      -z.shift
    ],
    /** Where a point ends up in the picture, in pixels from its top left. */
    project(point: Vector) {
      const w = -(dot(z.axis, point) + z.shift)
      return {
        x:
          (((dot(x.axis, point) + x.shift) * FOCAL) / aspect / w + 1) *
          (width / 2),
        y: (1 - ((dot(y.axis, point) + y.shift) * FOCAL) / w) * (height / 2)
      }
    },
    /** Above 0 on the side that faces the viewer, and 1 in its middle. */
    facing: (direction: Vector) =>
      (dot(direction, eye) - 1) / (Math.hypot(...eye) - 1)
  }
}

export type Camera = ReturnType<typeof createCamera>
