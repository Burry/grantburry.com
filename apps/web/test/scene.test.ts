/** @jest-environment node */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'

import { frame, type Gpu, init, target } from 'vgpu/node'

import { createScene, type View } from '@/scene/scene'
import { elementSlab, letterSlabs, packSlabs } from '@/scene/slabs'
import { expand } from '@/wordmark/expand'

const WIDTH = 400
const HEIGHT = 250
const EYE = { x: WIDTH / 2, y: HEIGHT / 2, z: 300 }

/** Relative luminance, as WCAG defines it. */
function luminance(rgb: ArrayLike<number>) {
  const [r = 0, g = 0, b = 0] = Array.from(rgb, (value) => {
    const c = value / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

// Needs a Vulkan driver, and a software one will do. CI always has one.
const gpu: Gpu | undefined = await init().catch((error: unknown) => {
  if (process.env.CI) throw error
  console.warn('No WebGPU adapter, skipping the scene tests.')
  return undefined
})

describe.skipIf(!gpu)('scene', () => {
  let pixels: Uint8Array
  let light: Float32Array
  const errors: string[] = []
  const copy = { x: 60, y: 130, width: 280, height: 100 }
  let brightest = 0

  const pixel = (x: number, y: number) =>
    Array.from(pixels.subarray((y * WIDTH + x) * 4, (y * WIDTH + x) * 4 + 3))

  beforeAll(async () => {
    if (!gpu) return
    gpu.gpu.addEventListener('uncapturederror', ({ error }) => {
      errors.push(error.message)
    })
    const scene = createScene(gpu, [WIDTH, HEIGHT])
    const output = target(gpu, { size: [WIDTH, HEIGHT], format: 'rgba8unorm' })
    await scene.compile(output)
    const view: View = {
      time: 12,
      width: WIDTH,
      height: HEIGHT,
      density: 1,
      eye: EYE,
      brightness: 1,
      pointer: { x: -999, y: -999, pull: 0 },
      energy: 0,
      travel: 0,
      twist: 0,
      pulse: { x: 0, y: 0, z: 0, age: 9, color: [1, 0, 0] },
      peak: 1,
      fade: 1,
      slabs: [
        ...letterSlabs(expand(1, false), { x: 20, y: 20, scale: 0.45 }, 0),
        elementSlab('red', { x: 40, y: 160, width: 120, height: 50 }, 0, 0),
        elementSlab('white', { x: 240, y: 160, width: 120, height: 50 }, 0, 0)
      ],
      quiet: []
    }
    frame(gpu, (current) => scene.render(current, output, view))
    pixels = await output.color.read({ mipLevel: 0, region: 'all' })

    for (let time = 0; time < 60; time += 4) {
      const quiet = { ...view, time, slabs: [], quiet: [copy] }
      frame(gpu, (current) => scene.render(current, output, quiet))
      const shot = await output.color.read({ mipLevel: 0, region: 'all' })
      for (let y = copy.y; y < copy.y + copy.height; y++) {
        const row = (y * WIDTH + copy.x) * 4
        for (let i = row; i < row + copy.width * 4; i += 4) {
          brightest = Math.max(brightest, luminance(shot.subarray(i, i + 3)))
        }
      }
    }
    frame(gpu, (current) => scene.render(current, output, view))
    light = await scene.light.color.readFloats({ mipLevel: 0, region: 'all' })
  })

  afterAll(() => gpu?.dispose())

  test('draws without a GPU error', () => {
    expect(errors).toEqual([])
  })

  test('paints white pure white, and red only tinted by nearby light', () => {
    expect(pixel(300, 185)).toEqual([255, 255, 255])
    const [red = 0, ...rest] = pixel(100, 185)
    expect(red).toBe(255)
    expect(Math.max(...rest)).toBeLessThan(12)
  })

  test('leaves grey copy readable whatever passes behind it', () => {
    const grey = luminance([0xa8, 0xa8, 0xa8])
    expect((grey + 0.05) / (brightest + 0.05)).toBeGreaterThan(4.5)
  })

  test('keeps the far end of the grid black', () => {
    expect(Math.max(...pixel(WIDTH / 2, HEIGHT / 2))).toBeLessThan(12)
  })

  test('lights the letters brighter than SDR white', () => {
    expect(light.reduce((a, b) => Math.max(a, b), 0)).toBeGreaterThan(2)
  })
})

test('slabs are packed back to front and capped', () => {
  const near = elementSlab('row', { x: 0, y: 0, width: 9, height: 9 }, 1, 0)
  const far = { ...near, front: -50 }
  const { data, count } = packSlabs([near, far], EYE)
  expect(count).toBe(2)
  expect(data[24]).toBe(-50)
  expect(
    packSlabs(
      Array.from({ length: 40 }, () => near),
      EYE
    ).count
  ).toBe(16)
})
