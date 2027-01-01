import {
  draw,
  effect,
  type Frame,
  type Gpu,
  sampler,
  type Surface,
  type Target,
  target
} from 'vgpu'

import { createPyramidBloom } from './bloom/pyramid-bloom'
import armorShader from './shaders/armor.wgsl'
import backdropShader from './shaders/backdrop.wgsl'
import presentShader from './shaders/present.wgsl'
import {
  type Eye,
  MAX_SLABS,
  packSlabs,
  type Rect,
  type Slab,
  SLAB_FLOATS
} from './slabs'

export const QUIET_ZONES = 4

export interface View {
  time: number
  width: number
  height: number
  /** Device pixels per CSS pixel. */
  density: number
  eye: Eye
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
  fade: number
  slabs: readonly Slab[]
  /** Screen rectangles of copy the grid should stay dark behind. */
  quiet: readonly Rect[]
}

/** Everything between the numbers in `View` and pixels. Knows no DOM. */
export function createScene(gpu: Gpu, size: readonly [number, number]) {
  const samp = sampler(gpu, { magFilter: 'linear', minFilter: 'linear' })
  const light = target(gpu, { size, format: 'rgba16float' })
  const bloom = createPyramidBloom(gpu, { size, levels: 5, radius: 0.8 })
  const slabs = gpu.gpu.createBuffer({
    label: 'slabs',
    size: MAX_SLABS * SLAB_FLOATS * 4,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
  })

  const backdrop = effect(gpu, backdropShader)
  const armor = draw(gpu, {
    shader: armorShader,
    geometry: { topology: 'triangle-strip', vertexCount: 4 },
    blend: 'premultiplied',
    set: { slabs }
  })
  const present = effect(gpu, presentShader, {
    set: { scene: light, bloom: bloom.texture, samp }
  })

  function setView(view: View) {
    const stage = {
      eye: [view.eye.x, view.eye.y, view.eye.z],
      time: view.time,
      view: [view.width, view.height],
      density: view.density,
      brightness: view.brightness,
      pointer: [view.pointer.x, view.pointer.y],
      pull: view.pointer.pull,
      energy: view.energy,
      travel: view.travel,
      twist: view.twist,
      pulseAge: view.pulse.age,
      pad: 0,
      pulse: [view.pulse.x, view.pulse.y, view.pulse.z],
      pulseColor: view.pulse.color,
      quiet: Array.from({ length: QUIET_ZONES }, (_, i) => {
        const zone = view.quiet[i]
        return zone ? [zone.x, zone.y, zone.width, zone.height] : [0, 0, 0, 0]
      })
    }
    backdrop.set({ stage })
    armor.set({ stage })
    present.set({
      present: {
        peak: view.peak,
        bloom: bloom.scale * 0.13,
        time: view.time,
        fade: view.fade
      }
    })
  }

  return {
    light,
    async compile(output: Target | Surface) {
      await Promise.all([
        backdrop.compile(light),
        armor.compile(light),
        present.compile(output)
      ])
    },
    resize(next: readonly [number, number]) {
      light.resize(next)
      bloom.resize(next)
      present.set({ bloom: bloom.texture })
    },
    render(frame: Frame, output: Target | Surface, view: View) {
      const packed = packSlabs(view.slabs, view.eye)
      gpu.gpu.queue.writeBuffer(slabs, 0, packed.data)
      setView(view)
      frame.pass({ target: light }, (pass) => {
        pass.draw(backdrop)
        if (packed.count) pass.draw(armor, { instances: packed.count })
      })
      bloom.encodeBloom(frame, light)
      frame.pass({ target: output }, (pass) => pass.draw(present))
    }
  }
}

export type Scene = ReturnType<typeof createScene>
