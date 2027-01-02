/** @jest-environment node */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'

import { frame, type Gpu, init, target } from 'vgpu/node'

import { ATLASES, ROUTES } from '@/content/places'
import { createCamera } from '@/globe/camera'
import { createCells, towards } from '@/globe/cells'
import { createGlobe } from '@/globe/globe'
import { LAND } from '@/globe/land'
import { createMotion } from '@/globe/motion'
import { PINS, poseFor } from '@/globe/views'

const WIDTH = 400
const HEIGHT = 300

const gpu: Gpu | undefined = await init().catch((error: unknown) => {
  if (process.env.CI) throw error
  console.warn('No WebGPU adapter, skipping the globe tests.')
  return undefined
})

describe('the cells', () => {
  const cells = createCells()
  const bits = Uint8Array.fromBase64(LAND)

  test('cover the earth, each with its neighbours', () => {
    expect(cells.centers).toHaveLength(10 * 64 ** 2 + 2)
    const sides = cells.sides(() => true)
    const counts = Array.from(sides.values(), (list) => list.length)
    expect(counts.filter((count) => count === 5)).toHaveLength(12)
    expect(counts.filter((count) => count === 6)).toHaveLength(
      cells.centers.length - 12
    )
  })

  test('have land where there is a place, and sea in the Pacific', () => {
    const land = (lat: number, lon: number) => {
      const cell = cells.nearest(towards([lat, lon]))
      return Boolean((bits[cell >> 3] ?? 0) & (1 << (cell & 7)))
    }
    expect(bits).toHaveLength(Math.ceil(cells.centers.length / 8))
    for (const { name, at } of ATLASES.flatMap(({ places }) => places))
      expect(land(...at), name).toBe(true)
    expect(land(0, -140)).toBe(false)
  })
})

test('every city with an airport has flights, and every flight goes somewhere', () => {
  for (const { ends, flights } of ROUTES) {
    expect(ends[0]).not.toBe(ends[1])
    expect(flights).toBeGreaterThanOrEqual(0)
  }
  const pairs = ROUTES.map(({ ends }) => ends.toSorted().join())
  expect(new Set(pairs).size).toBe(pairs.length)
  const flown = new Set(ROUTES.flatMap(({ ends }) => ends))
  for (const { places } of ATLASES)
    for (const { airports = [] } of places)
      for (const airport of airports) expect(flown).toContain(airport)
})

describe('the camera', () => {
  test('puts what it looks at in the middle', () => {
    for (const { atlas, name } of PINS) {
      const pose = poseFor(atlas, name)
      const camera = createCamera(pose, WIDTH, HEIGHT)
      const at = towards([pose.lat, pose.lon])
      const { x, y } = camera.project(at)
      expect(x).toBeCloseTo(WIDTH / 2)
      expect(y).toBeCloseTo(HEIGHT / 2)
      expect(camera.facing(at)).toBeGreaterThan(0.5)
      expect(camera.facing([-at[0], -at[1], -at[2]])).toBeLessThan(0)
    }
  })

  test('agrees with the matrix that the GPU gets', () => {
    const camera = createCamera(poseFor('lived'), WIDTH, HEIGHT)
    const point = towards([47.61, -122.33])
    const clip = [0, 1, 2, 3].map(
      (row) =>
        point.reduce(
          (sum, value, i) => sum + value * (camera.matrix[i * 4 + row] ?? 0),
          0
        ) + (camera.matrix[12 + row] ?? 0)
    )
    const [x = 0, y = 0, z = 0, w = 1] = clip
    expect(z / w).toBeWithin(0, 1)
    expect(camera.project(point).x).toBeCloseTo(((x / w + 1) * WIDTH) / 2)
    expect(camera.project(point).y).toBeCloseTo(((1 - y / w) * HEIGHT) / 2)
  })
})

describe('the motion', () => {
  /** Ten frames are a second, for at most a minute. */
  function settle(motion: ReturnType<typeof createMotion>, moves = true) {
    let frames = 0
    while (motion.advance(0.1, moves) && frames < 600) frames++
    return frames
  }

  test('comes to rest at a place, and takes the short way there', () => {
    const motion = createMotion()
    motion.show('traveled', 'Tokyo')
    motion.advance(0.1, false)
    expect(motion.pose.lon).toBeCloseTo(139.69 - 360)
    motion.show('lived', 'Denver')
    expect(settle(motion)).toBeWithin(10, 600)
    expect(motion.pose.lon).toBeCloseTo(-104.99)
  })

  test('only spins when nobody is looking closer', () => {
    const motion = createMotion()
    motion.show('traveled')
    const spins = () => {
      for (let i = 0; i < 100; i++) motion.advance(0.1, true)
      const before = motion.pose.lon
      motion.advance(0.1, true)
      return motion.pose.lon < before
    }
    expect(spins()).toBe(true)
    motion.state.hovered = true
    expect(spins()).toBe(false)
    motion.state.hovered = false
    motion.show('traveled', 'Rome')
    expect(spins()).toBe(false)
  })

  test('zooms between the whole earth and its surface', () => {
    const motion = createMotion()
    motion.show('traveled')
    motion.advance(0.1, false)
    expect(motion.pose.rise).toBe(0)
    motion.zoom(4)
    motion.advance(0.1, false)
    expect(motion.pose.reach).toBeCloseTo(1.12 / 4)
    expect(motion.pose.rise).toBe(1)
    const { lon } = motion.pose
    for (let i = 0; i < 100; i++) motion.advance(0.1, true)
    expect(motion.pose.lon).toBe(lon)

    motion.zoom(1000)
    expect(motion.pose.reach).toBeCloseTo(0.05)
    motion.zoom(0.001)
    expect(motion.pose.reach).toBeCloseTo(1.6)
  })

  test('only snows where people ski', () => {
    const motion = createMotion()
    motion.show('skied')
    for (let i = 0; i < 100; i++) motion.advance(0.1, true)
    expect(motion.state.snow).toBe(1)
    expect(motion.advance(0.1, true)).toBe(true)
    motion.show('lived')
    expect(settle(motion)).toBeWithin(10, 600)
    expect(motion.state.snow).toBe(0)
  })

  test('goes straight to the end without motion', () => {
    const motion = createMotion()
    motion.show('skied', 'Zermatt')
    expect(settle(motion, false)).toBe(0)
    expect(motion.pose.lat).toBe(45.98)
    expect(motion.state.shown).toBe(1)
    const red = PINS.filter((_, index) => motion.state.towers[index]?.red)
    expect(red.map(({ name }) => name)).toEqual(['Zermatt'])
  })
})

describe.skipIf(!gpu)('the picture', () => {
  let picture: Uint8Array
  const errors: string[] = []
  const pixel = (x: number, y: number) =>
    Array.from(picture.subarray((y * WIDTH + x) * 4, (y * WIDTH + x) * 4 + 3))

  beforeAll(async () => {
    if (!gpu) return
    gpu.gpu.addEventListener('uncapturederror', ({ error }) => {
      errors.push(error.message)
    })
    const globe = createGlobe(gpu)
    const size: [number, number] = [WIDTH, HEIGHT]
    const canvas = target(gpu, {
      size,
      format: 'rgba8unorm',
      depth: true,
      msaa: 4
    })
    await globe.compile(canvas)
    const motion = createMotion()
    motion.show('traveled', 'Denver')
    motion.advance(0.1, false)
    // A few flakes, to see that they are drawn without an error.
    motion.state.snow = 0.1
    const { pose, state } = motion
    frame(gpu, (current) =>
      globe.draw(current, canvas, {
        ...state,
        camera: createCamera({ ...pose, tilt: 0, reach: 1.2 }, ...size),
        middle: towards([pose.lat, pose.lon]),
        drift: [0, 0],
        size,
        density: 1,
        peak: 1
      })
    )
    picture = await canvas.color.read({ mipLevel: 0, region: 'all' })
  })

  afterAll(() => gpu?.dispose())

  test('draws without a GPU error', () => {
    expect(errors).toEqual([])
  })

  test('has a red tower in the middle, and space around the earth', () => {
    const [r = 0, g = 0, b = 0] = pixel(WIDTH / 2, HEIGHT / 2)
    expect(r).toBeGreaterThan(200)
    expect(Math.max(g, b)).toBeLessThan(80)
    for (const x of [2, WIDTH - 3]) expect(pixel(x, 2)).toEqual([0, 0, 0])
  })
})
