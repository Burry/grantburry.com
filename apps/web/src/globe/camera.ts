import { dot, plus, RADIANS, times, towards, type Vector } from './vector'

/** Half the height of the picture, as seen from a distance of one. */
const FOCAL = 3.7
const NEAR = 0.05
const FAR = 12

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

/** Looks at the earth, which has a radius of one, in a picture of this size. */
export function createCamera(pose: Pose, width: number, height: number) {
  const { lat, lon, rise, tilt, reach } = pose
  const out = towards([lat, lon])
  const north = towards([lat + 90, lon])
  const sin = Math.sin(tilt * RADIANS)
  const cos = Math.cos(tilt * RADIANS)
  // The axes of the picture. The last one points at the viewer.
  const right = towards([0, lon + 90])
  const up = plus(times(north, cos), out, sin)
  const back = plus(times(out, cos), north, -sin)

  const aspect = width / height
  const distance = (FOCAL * reach) / Math.min(1, aspect)
  const eye = plus(times(out, rise), back, distance)
  const wide = FOCAL / aspect
  const depth = FAR / (NEAR - FAR)
  const column = (x: number, y: number, z: number) => [
    x * wide,
    y * FOCAL,
    z * depth,
    -z
  ]

  return {
    eye,
    /** From the left, over the shoulder of the viewer. */
    light: plus(plus(times(right, -0.72), up, -0.28), back, 0.64),
    /** Degrees that one pixel in the middle of the picture covers. */
    pixel: ((distance + Math.min(0, rise - 1)) * 2) / FOCAL / height / RADIANS,
    matrix: [
      ...column(right[0], up[0], back[0]),
      ...column(right[1], up[1], back[1]),
      ...column(right[2], up[2], back[2]),
      -dot(right, eye) * wide,
      -dot(up, eye) * FOCAL,
      (NEAR - dot(back, eye)) * depth,
      dot(back, eye)
    ],
    /** Where a point ends up in the picture, in pixels from its top left. */
    project(point: Vector) {
      const seen = plus(point, eye, -1)
      const away = -dot(back, seen)
      return {
        x: ((dot(right, seen) * wide) / away + 1) * (width / 2),
        y: (1 - (dot(up, seen) * FOCAL) / away) * (height / 2)
      }
    },
    /** Above 0 on the side that faces the viewer, and 1 in its middle. */
    facing: (direction: Vector) =>
      (dot(direction, eye) - 1) / (Math.hypot(...eye) - 1)
  }
}

export type Camera = ReturnType<typeof createCamera>
