import { draw, type Frame, type Gpu, type Surface, type Target } from 'vgpu'

import { ATLASES, ROUTES, type Spot, SURFACE } from '@/content/places'

import type { Camera } from './camera'
import { createCells, type Side, towards, type Vector } from './cells'
import { LAND } from './land'
import ballShader from './shaders/ball.wgsl'
import landShader from './shaders/land.wgsl'
import rimShader from './shaders/rim.wgsl'
import routeShader from './shaders/route.wgsl'
import snowShader from './shaders/snow.wgsl'
import towerShader from './shaders/tower.wgsl'

const BALL_VERTICES = 192 * 96 * 6
const RIM_VERTICES = 256 * 6
const ROUTE_VERTICES = 64 * 6
/** Must match the size of the array in `tower.wgsl`. */
const MAX_TOWERS = 96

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
  const value = Math.sin(index * 127.1 + 11.7) * 43758.5453
  return value - Math.floor(value)
}

function packLand(centers: readonly Vector[], sides: Map<number, Side[]>) {
  const count = [...sides.values()].reduce((sum, list) => sum + list.length, 0)
  const data = new ArrayBuffer(count * 3 * 12)
  const places = new Int16Array(data)
  const infos = new Uint8Array(data)
  let vertex = 0
  const add = (at: Vector, out: number, coast: boolean, seed: number) => {
    places.set(
      [...at, out].map((value) => Math.round(value * 32767)),
      vertex * 6
    )
    infos.set([coast ? 255 : 0, seed * 255, 0, 0], vertex * 12 + 8)
    vertex++
  }
  for (const [cell, list] of sides)
    for (const { from, to, beyond } of list) {
      const coast = !sides.has(beyond)
      const seed = scatter(cell)
      add(centers[cell] ?? [0, 0, 0], 0, coast, seed)
      add(from, 1, coast, seed)
      add(to, 1, coast, seed)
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
  const cells = createCells()
  const bits = Uint8Array.fromBase64(LAND)
  const land = cells.sides((cell) =>
    Boolean((bits[cell >> 3] ?? 0) & (1 << (cell & 7)))
  )
  const upload = (label: string, data: ArrayBuffer | Float32Array) => {
    const buffer = gpu.gpu.createBuffer({
      label,
      size: data.byteLength,
      usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST
    })
    gpu.gpu.queue.writeBuffer(buffer, 0, data)
    return buffer
  }
  const attributes = (...list: [GPUVertexFormat, number][]) =>
    list.map(([format, offset], shaderLocation) => ({
      format,
      offset,
      shaderLocation
    }))

  const tiles = packLand(cells.centers, land)
  const tiled = ATLASES.flatMap(({ places }) => places).map(({ at }) =>
    cells.nearest(towards(at))
  )
  const directions = tiled.map(
    (cell): Vector => cells.centers[cell] ?? [0, 0, 0]
  )
  const towers = new Float32Array(
    directions.flatMap((middle, index) =>
      raise(middle, land.get(tiled[index] ?? 0) ?? [], index)
    )
  )
  const most = Math.sqrt(Math.max(...ROUTES.map(({ flights }) => flights)))
  /** Planes rise over the ground. Ships and cars don't. */
  const line = (from: Spot, to: Spot, flights: number, lift: number) => [
    ...towards(from),
    Math.sqrt(flights) / most,
    ...towards(to),
    scatter(from[0] + to[1]),
    lift
  ]
  const routes = new Float32Array([
    ...ROUTES.flatMap(({ from, to, flights }) => line(from, to, flights, 1)),
    ...SURFACE.flatMap((stops) =>
      stops.flatMap((to, index) => {
        const from = stops[index - 1]
        return from ? line(from, to, 0, 0) : []
      })
    )
  ])

  const heights = gpu.gpu.createBuffer({
    label: 'towers',
    size: MAX_TOWERS * 16,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
  })
  const ball = draw(gpu, { shader: ballShader, vertices: BALL_VERTICES })
  const ground = draw(gpu, {
    shader: landShader,
    geometry: {
      vertexCount: tiles.byteLength / 12,
      vertexBuffers: [upload('land', tiles)],
      vertexBufferLayouts: [
        {
          arrayStride: 12,
          attributes: attributes(['snorm16x4', 0], ['unorm8x4', 8])
        }
      ]
    }
  })
  const lights = draw(gpu, {
    shader: towerShader,
    geometry: {
      vertexCount: towers.length / 8,
      vertexBuffers: [upload('tower', towers)],
      vertexBufferLayouts: [
        {
          arrayStride: 32,
          attributes: attributes(
            ['float32x3', 0],
            ['float32', 12],
            ['float32x3', 16],
            ['float32', 28]
          )
        }
      ]
    },
    set: { towers: heights }
  })
  const flights = draw(gpu, {
    shader: routeShader,
    geometry: {
      vertexCount: ROUTE_VERTICES,
      instanceCount: routes.length / 9,
      vertexBuffers: [upload('routes', routes)],
      vertexBufferLayouts: [
        {
          arrayStride: 36,
          stepMode: 'instance',
          attributes: attributes(
            ['float32x3', 0],
            ['float32', 12],
            ['float32x3', 16],
            ['float32', 28],
            ['float32', 32]
          )
        }
      ]
    },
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
  const all = [ground, lights, ball, rim, flights, snow]

  return {
    /** Where the towers stand, which is in the middle of a tile. */
    directions,

    compile: (surface: Target | Surface) =>
      Promise.all(all.map((part) => part.compile(surface))),

    draw(frame: Frame, target: Target | Surface, view: GlobeView) {
      const { camera, towers } = view
      gpu.gpu.queue.writeBuffer(
        heights,
        0,
        new Float32Array(
          towers.flatMap(({ height, pointed, red }) => [
            height,
            pointed,
            red,
            0
          ])
        )
      )
      const globe = {
        matrix: camera.matrix,
        eye: camera.eye,
        time: view.time,
        light: camera.light,
        peak: view.peak,
        middle: view.middle,
        shown: view.shown,
        size: view.size,
        density: view.density,
        routes: view.routes,
        drift: view.drift,
        snow: view.snow
      }
      for (const part of all) part.set({ globe })
      frame.pass({ target, clear: [0, 0, 0, 1] }, (pass) => {
        for (const part of all.slice(0, -1)) pass.draw(part)
        if (view.snow) pass.draw(snow, { instances: flakesOn(view.size) })
      })
    }
  }
}
