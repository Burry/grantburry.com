import { draw, type Frame, geometry, type Gpu, type Target } from 'vgpu'

import { ATLASES } from '@/content/places'
import { ROUTES, type Spot, SURFACE } from '@/content/routes'

import type { Camera } from './camera'
import { createCells, type Side } from './cells'
import { LAND } from './land'
import ballShader from './shaders/ball.wgsl'
import landShader from './shaders/land.wgsl'
import rimShader from './shaders/rim.wgsl'
import routeShader from './shaders/route.wgsl'
import snowShader from './shaders/snow.wgsl'
import towerShader from './shaders/tower.wgsl'
import { towards, type Vector } from './vector'

const BALL_VERTICES = 192 * 96 * 6
const RIM_VERTICES = 256 * 6
const ROUTE_VERTICES = 64 * 6
/** Must match the size of the array in `tower.wgsl`. */
const MAX_TOWERS = 96
const NONE = [0, 0, 0, 0]

export interface Tower {
  height: number
  /** 1 for a peak. */
  pointed: number
  /** 1 for red, and 0 for white. */
  red: number
}

export interface GlobeView {
  time: number
  camera: Camera
  middle: Vector
  shown: number
  routes: number
  snow: number
  drift: readonly [x: number, y: number]
  towers: readonly Tower[]
  size: readonly [width: number, height: number]
  density: number
  peak: number
}

const flakesOn = ([width, height]: GlobeView['size']) =>
  Math.round(90 + (width * height) / 2200)

/** Looks random, and is the same every time. */
const scatter = (index: number) => {
  const value = Math.sin(index * 127.1 + 11.7) * 43_758.5453
  return value - Math.floor(value)
}

// `Uint8Array.fromBase64` is newer than some browsers that have WebGPU.
const bits = Uint8Array.from(atob(LAND), (char) => char.codePointAt(0) ?? 0)
export const isLand = (cell: number) =>
  (((bits[cell >> 3] ?? 0) >> (cell & 7)) & 1) === 1

/** One triangle for each side of each tile, in 12 bytes a corner. */
function packLand(
  centerOf: (cell: number) => Vector,
  sides: ReadonlyMap<number, readonly Side[]>
) {
  const count = [...sides.values()].reduce((sum, list) => sum + list.length, 0)
  const data = new ArrayBuffer(count * 3 * 12)
  const places = new Int16Array(data)
  const infos = new Uint8Array(data)
  let corner = 0
  for (const [cell, list] of sides) {
    const seed = scatter(cell) * 255
    for (const { from, to, beyond } of list) {
      const coast = sides.has(beyond) ? 0 : 255
      for (const at of [
        [...centerOf(cell), 0],
        [...from, 1],
        [...to, 1]
      ]) {
        places.set(
          at.map((value) => Math.round(value * 32_767)),
          corner * 6
        )
        infos.set([coast, seed], corner * 12 + 8)
        corner += 1
      }
    }
  }
  return data
}

/** A roof and walls for one cell, which `tower.wgsl` raises. */
const raise = (middle: Vector, sides: readonly Side[], index: number) =>
  sides.flatMap(({ from, to }) =>
    (
      [
        [middle, 1],
        [from, 1],
        [to, 1],
        [from, 0],
        [to, 0],
        [to, 1],
        [from, 0],
        [to, 1],
        [from, 1]
      ] as const
    ).flatMap(([at, rise]) => [...at, rise, ...middle, index])
  )

/** Everything between the numbers in `GlobeView` and pixels. Knows no DOM. */
export function createGlobe(gpu: Gpu) {
  const { centerOf, nearest, sides } = createCells()
  const land = sides(isLand)
  const tiles = ATLASES.flatMap(({ places }) => places).map(({ at }) =>
    nearest(towards(at))
  )
  const directions = tiles.map(centerOf)

  const most = Math.sqrt(Math.max(...ROUTES.map(({ flights }) => flights)))
  /** Planes rise over the ground. Ships and cars don't. */
  const line = (from: Spot, to: Spot, flights: number, lift: number) => [
    ...towards(from),
    Math.sqrt(flights) / most,
    ...towards(to),
    scatter(from[0] + to[1]),
    lift
  ]
  const routes = [
    ...ROUTES.flatMap(({ from, to, flights }) => line(from, to, flights, 1)),
    ...SURFACE.flatMap((stops) =>
      stops.flatMap((to, index) => {
        const from = stops[index - 1]
        return from ? line(from, to, 0, 0) : []
      })
    )
  ]

  const ball = draw(gpu, { shader: ballShader, vertices: BALL_VERTICES })
  const ground = draw(gpu, {
    shader: landShader,
    geometry: geometry(gpu, {
      buffers: [
        {
          data: packLand(centerOf, land),
          attributes: { at: 'snorm16x4', info: 'unorm8x4' }
        }
      ]
    })
  })
  const lights = draw(gpu, {
    shader: towerShader,
    geometry: geometry(gpu, {
      buffers: [
        {
          data: new Float32Array(
            directions.flatMap((middle, index) =>
              raise(middle, land.get(tiles[index] ?? 0) ?? [], index)
            )
          ),
          attributes: {
            at: 'float32x3',
            rise: 'float32',
            middle: 'float32x3',
            index: 'float32'
          }
        }
      ]
    })
  })
  const flights = draw(gpu, {
    shader: routeShader,
    geometry: geometry(gpu, {
      vertexCount: ROUTE_VERTICES,
      buffers: [
        {
          data: new Float32Array(routes),
          stepMode: 'instance',
          attributes: {
            a: 'float32x3',
            weight: 'float32',
            b: 'float32x3',
            seed: 'float32',
            lift: 'float32'
          }
        }
      ]
    }),
    blend: 'premultiplied',
    depth: { write: false, compare: 'less-equal' }
  })
  const rim = draw(gpu, {
    shader: rimShader,
    vertices: RIM_VERTICES,
    blend: 'premultiplied',
    depth: { write: false, compare: 'less-equal' }
  })
  const snow = draw(gpu, {
    shader: snowShader,
    vertices: 6,
    blend: 'premultiplied',
    depth: { write: false, compare: 'always' }
  })
  const solid = [ground, lights, ball, rim, flights]
  const all = [...solid, snow]

  return {
    /** Where the towers stand, which is in the middle of a tile. */
    directions,

    compile: (target: Target) =>
      Promise.all(all.map((part) => part.compile(target))),

    draw(frame: Frame, target: Target, view: GlobeView) {
      const { camera, towers, ...rest } = view
      const { matrix, eye, light } = camera
      const globe = { matrix, eye, light, ...rest }
      for (const part of all) part.set({ globe })
      lights.set({
        towers: {
          each: Array.from({ length: MAX_TOWERS }, (_, index) => {
            const tower = towers[index]
            return tower ? [tower.height, tower.pointed, tower.red, 0] : NONE
          })
        }
      })
      frame.pass({ target, clear: [0, 0, 0, 1] }, (pass) => {
        for (const part of solid) pass.draw(part)
        if (view.snow) pass.draw(snow, { instances: flakesOn(view.size) })
      })
    }
  }
}
