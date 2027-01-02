import { eyeDistance } from '@/lib/math'

import { type Body, cornersOf } from './body'

/** How far the sides of a block go back, in blocks. */
const DEPTH = 0.8

interface Solid {
  body: Body
  size: number
  light: number
  /** From 0 for out of sight to 1. */
  shown: number
}

interface Look {
  /** One block, in CSS pixels. */
  unit: number
  /** Looks from one fixed place, instead of the middle of the screen. */
  still: boolean
}

type Point = readonly [x: number, y: number]

/** Draws what is behind the blocks, to the vanishing point of the corridor. */
export function drawSides(
  context: CanvasRenderingContext2D,
  solids: readonly Solid[],
  { unit, still }: Look
) {
  const { clientWidth, clientHeight } = document.documentElement
  const { canvas } = context
  const box = canvas.getBoundingClientRect()
  const scale = devicePixelRatio
  const width = Math.round(box.width * scale)
  const height = Math.round(box.height * scale)
  if (canvas.width !== width) canvas.width = width
  if (canvas.height !== height) canvas.height = height
  context.setTransform(scale, 0, 0, scale, 0, 0)
  context.clearRect(0, 0, box.width, box.height)
  const eye = {
    x: clientWidth / 2 - box.x,
    y: still ? -box.height / 4 : clientHeight / 2 - box.y,
    z: eyeDistance(clientWidth, clientHeight)
  }

  function drawSide(from: Point, to: Point, back: number, light: number) {
    const facing =
      (eye.x - from[0]) * (to[1] - from[1]) -
      (eye.y - from[1]) * (to[0] - from[0])
    if (facing <= 0) return
    const behind = ([x, y]: Point): Point => [
      eye.x + (x - eye.x) * back,
      eye.y + (y - eye.y) * back
    ]
    const middle = (a: Point, b: Point): Point => [
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2
    ]
    const [start, end] = [behind(from), behind(to)]
    const fade = context.createLinearGradient(
      ...middle(from, to),
      ...middle(start, end)
    )
    fade.addColorStop(0, `rgb(255 255 255 / ${light})`)
    fade.addColorStop(1, `rgb(255 255 255 / ${light * 0.08})`)
    context.beginPath()
    context.moveTo(...from)
    for (const point of [to, end, start]) context.lineTo(...point)
    context.closePath()
    for (const fill of ['#000', fade]) {
      context.fillStyle = fill
      context.fill()
    }
  }

  const placed = solids
    .map((solid) => {
      const x = box.width / 2 + solid.body.x * unit
      const y = box.height + solid.body.y * unit
      return { ...solid, x, y, far: Math.hypot(x - eye.x, y - eye.y) }
    })
    // Only a block that is closer to that point can cover a side.
    .toSorted((a, b) => b.far - a.far)
  for (const { body, size, light, shown, x, y } of placed) {
    context.globalAlpha = shown
    // Larger ones go less far for their size, or would be more side than front.
    const back = eye.z / (eye.z + Math.sqrt(size) * unit * DEPTH)
    const corners = cornersOf(body).map(([cx, cy]): Point => [
      x + (cx - body.x) * size * unit,
      y + (cy - body.y) * size * unit
    ])
    for (const [index, from] of corners.entries())
      drawSide(from, corners[(index + 1) % 4] ?? from, back, light)
  }
}
