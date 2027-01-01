import { draw, type Frame, type Gpu, type Surface, type Target } from 'vgpu'

import { BAR_FLOATS, MAX_BARS, type packBars } from './bars'
import gridShader from './shaders/grid.wgsl'
import ribbonShader from './shaders/ribbon.wgsl'
import wordmarkShader from './shaders/wordmark.wgsl'

export interface View {
  time: number
  width: number
  height: number
  eye: { x: number; y: number; z: number }
  brightness: number
  pointer: { x: number; y: number; pull: number }
  energy: number
  travel: number
  twist: number
  pulse: {
    x: number
    y: number
    z: number
    age: number
    color: readonly [number, number, number]
  }
  /** Brightest output, where 1 is SDR white. */
  peak: number
}

/** The part of the viewport a canvas shows, in CSS pixels. */
export interface Crop {
  x: number
  y: number
  width: number
  height: number
  /** Canvas pixels per CSS pixel. */
  density: number
}

const WALLS = 4
const WALL_SEGMENTS = 128
const WALL_COLUMNS = 16
const RIBBONS = 5
const RIBBON_LEGS = 3
const RIBBON_SEGMENTS = 24

const stageOf = (view: View, crop: Crop) => ({
  eye: [view.eye.x, view.eye.y, view.eye.z],
  time: view.time,
  view: [view.width, view.height],
  origin: [crop.x, crop.y],
  size: [crop.width, crop.height],
  density: crop.density,
  peak: view.peak,
  pointer: [view.pointer.x, view.pointer.y],
  pull: view.pointer.pull,
  energy: view.energy,
  travel: view.travel,
  twist: view.twist,
  pulseAge: view.pulse.age,
  brightness: view.brightness,
  pulse: [view.pulse.x, view.pulse.y, view.pulse.z],
  pulseColor: view.pulse.color
})

/**
 * Everything between the numbers in `View` and pixels. Knows no DOM. Each of
 * the two drawings is one pass straight into its canvas.
 */
export function createScene(gpu: Gpu) {
  const buffer = gpu.gpu.createBuffer({
    label: 'bars',
    size: MAX_BARS * BAR_FLOATS * 4,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
  })
  const walls = draw(gpu, {
    shader: gridShader,
    vertices: WALLS * WALL_SEGMENTS * WALL_COLUMNS * 6
  })
  const ribbons = draw(gpu, {
    shader: ribbonShader,
    vertices: RIBBON_LEGS * RIBBON_SEGMENTS * 6,
    // Once for the ribbon and once for its reflection.
    instances: RIBBONS * 2,
    blend: 'premultiplied'
  })
  const halo = draw(gpu, {
    shader: wordmarkShader,
    entry: { vertex: 'vs_halo', fragment: 'fs_halo' },
    vertices: 6,
    blend: 'premultiplied',
    depth: false,
    set: { bars: buffer }
  })
  const letters = draw(gpu, {
    shader: wordmarkShader,
    // A front and four sides. Nobody sees the back.
    vertices: 30,
    set: { bars: buffer }
  })

  return {
    async compile(grid: Target | Surface, wordmark: Target | Surface) {
      await Promise.all([
        walls.compile(grid),
        ribbons.compile(grid),
        halo.compile(wordmark),
        letters.compile(wordmark)
      ])
    },

    /** The corridor. Opaque, and as large as the viewport. */
    grid(frame: Frame, target: Target | Surface, view: View, density: number) {
      const { width, height } = view
      const stage = stageOf(view, { x: 0, y: 0, width, height, density })
      walls.set({ stage })
      ribbons.set({ stage })
      frame.pass({ target }, (pass) => {
        pass.draw(walls)
        pass.draw(ribbons)
      })
    },

    /** The letters, over a transparent background. */
    wordmark(
      frame: Frame,
      target: Target | Surface,
      view: View,
      crop: Crop,
      { data, count }: ReturnType<typeof packBars>
    ) {
      const stage = stageOf(view, crop)
      gpu.gpu.queue.writeBuffer(buffer, 0, data)
      halo.set({ stage })
      letters.set({ stage })
      frame.pass({ target, clear: [0, 0, 0, 0] }, (pass) => {
        pass.draw(halo, { instances: count })
        pass.draw(letters, { instances: count })
      })
    }
  }
}

export type Scene = ReturnType<typeof createScene>
