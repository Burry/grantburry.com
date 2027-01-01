import type { LetterPose } from '@/wordmark/expand'
import type { Block } from '@/wordmark/letters'

export interface Placement {
  /** Top left of the wordmark in the viewport, in CSS pixels. */
  x: number
  y: number
  /** CSS pixels per letter unit. */
  scale: number
}

type Rgb = readonly [number, number, number]

export interface Slab {
  bars: readonly Block[]
  /** Nearest face, in CSS pixels towards the viewer. */
  front: number
  depth: number
  bevel: number
  /** CSS pixels per unit of detail: strips, grooves, grain. */
  unit: number
  /** How far in from the outline the light strip runs, in units. */
  strip: number
  /** Half the width of the light strip, in units. */
  line: number
  /** Brightness of the red seam round the flanks. */
  seam: number
  /** How much of the face is flat paint instead of armour. */
  solid: number
  paint: Rgb
  alpha: number
  /** Inner radius over outer radius. Zero draws the bars instead of a disc. */
  ring: number
  spin: number
  tip: { x: number; y: number; z: number; radius: number; heat: number }
}

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

export interface Eye {
  x: number
  y: number
  z: number
}

export const MAX_SLABS = 16
export const SLAB_FLOATS = 44
const MAX_BARS = 5

const WHITE: Rgb = [1, 1, 1]
const RED: Rgb = [1, 0, 0]
const LETTER_DEPTH = 44

const PANEL: Omit<Slab, 'bars' | 'depth'> = {
  front: 0,
  bevel: 2.5,
  unit: 1,
  strip: 7,
  line: 1,
  seam: 1,
  solid: 0,
  paint: WHITE,
  alpha: 1,
  ring: 0,
  spin: 0,
  tip: { x: 0, y: 0, z: 0, radius: 1, heat: 0 }
}

/** `solid` runs from the flat white logo at 1 to lit armour at 0. */
export function letterSlabs(
  poses: readonly LetterPose[],
  place: Placement,
  solid: number
): Slab[] {
  const { scale } = place
  return poses
    .filter((pose) => pose.blocks.length > 0)
    .map((pose) => {
      const left = place.x + pose.x * scale
      const top = place.y + pose.y * scale
      const front = pose.lift * scale
      return {
        ...PANEL,
        bars: pose.blocks.map((block) => ({
          x: left + block.x * scale,
          y: top + block.y * scale,
          w: block.w * scale,
          h: block.h * scale
        })),
        front,
        depth: Math.max(LETTER_DEPTH * (1 - solid) * scale, 1),
        bevel: 2.2 * (1 - solid) * scale,
        unit: scale,
        strip: 10,
        line: 2.6,
        solid,
        tip: {
          x: left + pose.tip.x * scale,
          y: top + pose.tip.y * scale,
          z: front,
          radius: 14 * scale,
          heat: pose.tip.heat * (1 - solid)
        }
      }
    })
}

export type SlabKind = 'white' | 'red' | 'row' | 'disc'

/** The armour under a DOM element. `active` is how far it is hovered, 0 to 1. */
export function elementSlab(
  kind: SlabKind,
  rect: Rect,
  active: number,
  time: number
): Slab {
  const bars = [{ x: rect.x, y: rect.y, w: rect.width, h: rect.height }]
  switch (kind) {
    case 'white':
    case 'red':
      return {
        ...PANEL,
        bars,
        depth: 40 + 50 * active,
        solid: 1,
        paint: kind === 'red' ? RED : WHITE,
        seam: 0.7 + active * 0.6
      }
    case 'row':
      return { ...PANEL, bars, depth: 1 + 70 * active, alpha: active }
    case 'disc':
      return {
        ...PANEL,
        bars,
        depth: 60 + 30 * active,
        bevel: 6,
        ring: 0.46,
        spin: time * 0.05,
        unit: rect.width / 200
      }
  }
}

function extent(slab: Slab) {
  return {
    x0: Math.min(...slab.bars.map((b) => b.x)),
    y0: Math.min(...slab.bars.map((b) => b.y)),
    x1: Math.max(...slab.bars.map((b) => b.x + b.w)),
    y1: Math.max(...slab.bars.map((b) => b.y + b.h))
  }
}

/** The rectangle a slab can cover on screen, seen from the eye. */
export function screenBounds(slab: Slab, eye: Eye) {
  const { x0, y0, x1, y1 } = extent(slab)
  const scales = [slab.front, slab.front - slab.depth].map(
    (z) => eye.z / (eye.z - z)
  )
  const project = (value: number, center: number) =>
    scales.map((k) => center + (value - center) * k)
  return {
    x0: Math.min(...project(x0, eye.x)) - 2,
    y0: Math.min(...project(y0, eye.y)) - 2,
    x1: Math.max(...project(x1, eye.x)) + 2,
    y1: Math.max(...project(y1, eye.y)) + 2
  }
}

/** Packs slabs back to front for the `Slab` struct in armor.wgsl. */
export function packSlabs(
  slabs: readonly Slab[],
  eye: Eye,
  into = new Float32Array(MAX_SLABS * SLAB_FLOATS)
): { data: Float32Array<ArrayBuffer>; count: number } {
  const order = (slab: Slab) => {
    const { x0, y0, x1, y1 } = extent(slab)
    const away = Math.hypot((x0 + x1) / 2 - eye.x, (y0 + y1) / 2 - eye.y)
    return slab.front * 1e4 - away
  }
  const visible = slabs.toSorted((a, b) => order(a) - order(b))

  for (const [index, slab] of visible.slice(-MAX_SLABS).entries()) {
    const at = index * SLAB_FLOATS
    const { x0, y0, x1, y1 } = screenBounds(slab, eye)
    into.fill(0, at, at + SLAB_FLOATS)
    into.set([x0, y0, x1, y1], at)
    for (const [i, bar] of slab.bars.slice(0, MAX_BARS).entries()) {
      into.set([bar.x, bar.y, bar.w, bar.h], at + 4 + i * 4)
    }
    into.set(
      [
        ...[slab.front, slab.depth, slab.bevel, slab.bars.length],
        ...[slab.solid, slab.unit, slab.strip, slab.tip.heat],
        ...[slab.tip.x, slab.tip.y, slab.tip.z, slab.tip.radius],
        ...[...slab.paint, slab.alpha],
        ...[slab.line, slab.seam, slab.ring, slab.spin]
      ],
      at + 24
    )
  }
  return { data: into, count: Math.min(visible.length, MAX_SLABS) }
}
