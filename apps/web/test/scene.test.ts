/** @jest-environment node */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'

import { frame, type Gpu, init, target } from 'vgpu/node'

import { BAR_FLOATS, MAX_BARS, packBars } from '@/scene/bars'
import { createScene, type View } from '@/scene/scene'
import { expand } from '@/wordmark/expand'

const WIDTH = 400
const HEIGHT = 250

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

const PLACE = { x: 20, y: 20, scale: 0.45 }
const VIEW: View = {
  time: 12,
  width: WIDTH,
  height: HEIGHT,
  eye: { x: WIDTH / 2, y: HEIGHT / 2, z: 300 },
  brightness: 1,
  pointer: { x: -999, y: -999, pull: 0 },
  energy: 0,
  travel: 0,
  twist: 0.2,
  pulse: { x: 0, y: 0, z: 0, age: 9, color: [1, 0, 0] },
  peak: 1
}

describe.skipIf(!gpu)('scene', () => {
  let grid: Uint8Array
  let letters: Uint8Array
  const errors: string[] = []

  const pixel = (image: Uint8Array, x: number, y: number) =>
    Array.from(image.subarray((y * WIDTH + x) * 4, (y * WIDTH + x) * 4 + 4))

  beforeAll(async () => {
    if (!gpu) return
    gpu.gpu.addEventListener('uncapturederror', ({ error }) => {
      errors.push(error.message)
    })
    const size: [number, number] = [WIDTH, HEIGHT]
    const scene = createScene(gpu)
    const back = target(gpu, { size, format: 'rgba8unorm' })
    const front = target(gpu, {
      size,
      format: 'rgba8unorm',
      depth: true,
      msaa: 4
    })
    await scene.compile(back, front)
    const bars = packBars(expand(1, false), PLACE)
    frame(gpu, (current) => {
      scene.grid(current, back, VIEW, 1)
      scene.wordmark(
        current,
        front,
        VIEW,
        { x: 0, y: 0, width: WIDTH, height: HEIGHT, density: 1 },
        bars
      )
    })
    grid = await back.color.read({ mipLevel: 0, region: 'all' })
    letters = await front.color.read({ mipLevel: 0, region: 'all' })
  })

  afterAll(() => gpu?.dispose())

  test('draws without a GPU error', () => {
    expect(errors).toEqual([])
  })

  test('draws a lit grid with a black far end', () => {
    expect(grid.some((value, i) => i % 4 === 0 && value > 120)).toBe(true)
    const [r = 0, g = 0, b = 0] = pixel(grid, WIDTH / 2, HEIGHT / 2)
    expect(Math.max(r, g, b)).toBeLessThan(12)
  })

  test('faces are pure white with nothing showing through', () => {
    const { data, count } = packBars(expand(1, false), PLACE)
    for (let i = 0; i < count; i++) {
      const [x = 0, y = 0, w = 0, h = 0] = data.subarray(i * BAR_FLOATS)
      for (let row = Math.ceil(y) + 1; row < y + h - 2; row++) {
        for (let column = Math.ceil(x) + 1; column < x + w - 2; column++) {
          expect(pixel(letters, column, row)).toEqual([255, 255, 255, 255])
        }
      }
    }
  })

  test('leaves the canvas clear away from the letters', () => {
    expect(pixel(letters, WIDTH / 2, HEIGHT - 2)).toEqual([0, 0, 0, 0])
  })
})

test('every letter fits in the bar buffer, and no more than that', () => {
  const place = { x: 0, y: 0, scale: 1 }
  const poses = expand(1, false)
  const blocks = poses.reduce((sum, pose) => sum + pose.blocks.length, 0)
  expect(blocks).toBeLessThanOrEqual(MAX_BARS)
  expect(packBars(poses, place).count).toBe(blocks)
  expect(packBars([...poses, ...poses, ...poses], place).count).toBe(MAX_BARS)
})

test('grey copy on a scrim stays readable over the brightest light', async () => {
  const css = await Bun.file(
    new URL('../../../packages/ui/src/styles/globals.css', import.meta.url)
  ).text()
  const [, opacity] =
    /@utility scrim {\s+background: rgb\(0 0 0 \/ (\d+)%\)/.exec(css) ?? []
  const behind = 255 * (1 - Number(opacity) / 100)
  const grey = luminance([0xa8, 0xa8, 0xa8])
  const ratio = (grey + 0.05) / (luminance([behind, behind, behind]) + 0.05)
  expect(ratio).toBeGreaterThan(4.5)
})
