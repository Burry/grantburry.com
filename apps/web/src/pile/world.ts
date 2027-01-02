import { clamp } from '@/lib/math'

import { type Body, corner, cornersOf, HALF, STEP, type Vector } from './body'
import {
  type Contact,
  type Grip,
  prepare,
  pull,
  pullOf,
  solve
} from './impulses'

/** Where two bodies overlap. */
interface Touch {
  /** The same from one step to the next. */
  key: number
  a: Body
  /** The floor and the walls are not bodies. */
  b?: Body
  /** From a to b. */
  way: Vector
  at: Vector
  depth: number
}

const GRAVITY = 30
const ROUNDS = 14
/** How much blocks may overlap, and how fast more than that is undone. */
const SLOP = 0.015
const CORRECTION = 0.12 / STEP
/** Slower than this, blocks are held back until they stop. */
const SLOW = 0.6
const STILL = 0.07
/** How far from it a sweep is felt. */
const REACH = 1.4
/** How soon a block in a hand stops swinging. */
const SWING = 5
/** Blocks get thrown no faster than this, so they come back soon. */
const THROW = 28
/** How long everything has to be still before it counts as at rest. */
const REST = 0.35

// oxlint-disable-next-line unicorn/prefer-modern-math-apis -- It isn't exact.
const size = (x: number, y: number, z = 0) => Math.sqrt(x * x + y * y + z * z)

/**
 * Just enough physics for a pile of square blocks. They fall, hit each other
 * and come to rest, with the impulses of the last step as a start for the next,
 * which is what keeps a tall pile still.
 *
 * Lengths are in blocks, from the middle of the floor, and y points down. Every
 * step is as long as the last, and only uses arithmetic that is exact to the
 * last bit in every browser. `Math.sin` and the like are not. The same start
 * therefore always has the same end.
 */
export class World {
  private contacts = new Map<number, Contact>()
  private grip: Grip | undefined
  private still = 0

  readonly bodies: readonly Body[]
  /** Between the walls. */
  width: number

  constructor(bodies: readonly Body[], width: number) {
    this.bodies = bodies
    this.width = width
  }

  get resting() {
    return this.still >= REST
  }

  wake() {
    this.still = 0
  }

  /** Something passes at this speed, and takes what is near with it. */
  sweep(from: Vector, to: Vector, [vx, vy]: Vector) {
    const [dx, dy] = [to[0] - from[0], to[1] - from[1]]
    const length = dx * dx + dy * dy || 1
    for (const body of this.bodies) {
      if (body.away) continue
      const [px, py] = [body.x - from[0], body.y - from[1]]
      const share = clamp((px * dx + py * dy) / length)
      const [x, y] = [px - dx * share, py - dy * share]
      const near = 1 - size(x, y) / REACH
      if (near <= 0) continue
      body.vx += (vx - body.vx) * near
      body.vy += (vy - body.vy) * near
      // Off centre, it also turns them.
      body.spin += (y * vx - x * vy) * near
      this.still = 0
    }
  }

  /** Takes hold of a block at a point, which follows `drag` from here on. */
  grab(body: Body, to: Vector) {
    const [dx, dy] = [to[0] - body.x, to[1] - body.y]
    const { cos, sin } = body
    this.grip = { body, at: [dx * cos + dy * sin, dy * cos - dx * sin], to }
    this.still = 0
  }

  drag(to: Vector) {
    if (this.grip) this.grip.to = to
  }

  /** Lets go, and the block keeps going the way it was. */
  release() {
    const body = this.grip?.body
    this.grip = undefined
    if (!body) return
    const slower = Math.min(1, THROW / (size(body.vx, body.vy) || 1))
    body.vx *= slower
    body.vy *= slower
  }

  /** Moves on until everything lies still, and no further than this. */
  settle(steps = 3000) {
    for (let step = 0; step < steps && !this.resting; step++) this.step()
    return this.resting
  }

  step() {
    const before = this.contacts
    this.contacts = new Map()
    this.findContacts()
    for (const body of this.bodies) if (!body.away) body.vy += GRAVITY * STEP
    for (const contact of this.contacts.values())
      prepare(contact, before.get(contact.key))
    const hand = this.grip && pullOf(this.grip)
    for (let round = 0; round < ROUNDS; round++) {
      if (hand) pull(hand)
      for (const contact of this.contacts.values()) solve(contact)
    }
    if (hand) hand.body.spin *= 1 - SWING * STEP

    let moving = Boolean(hand)
    for (const body of this.bodies) {
      if (body.away) continue
      body.x += body.vx * STEP
      body.y += body.vy * STEP
      const turn = body.spin * STEP
      const cos = body.cos - body.sin * turn
      const sin = body.sin + body.cos * turn
      const length = size(cos, sin)
      body.cos = cos / length
      body.sin = sin / length
      const speed = size(body.vx, body.vy, body.spin)
      // What hardly moves is about to stop, so that it does.
      const calm = 1 - (speed < SLOW ? 6 : 0.6) * STEP
      body.vx *= calm
      body.vy *= calm
      body.spin *= calm
      moving ||= speed > STILL
    }
    this.still = moving ? 0 : this.still + STEP
  }

  private add({ key, a, b, way: [nx, ny], at: [x, y], depth }: Touch) {
    this.contacts.set(key, {
      key,
      a,
      b,
      nx,
      ny,
      ax: x - a.x,
      ay: y - a.y,
      bx: b ? x - b.x : 0,
      by: b ? y - b.y : 0,
      push: 0,
      drag: 0,
      target: Math.max(0, depth - SLOP) * CORRECTION,
      massN: 0,
      massT: 0
    })
  }

  private findContacts() {
    const { bodies } = this
    for (const [i, a] of bodies.entries()) {
      if (a.away) continue
      this.edges(a, i)
      for (let j = i + 1; j < bodies.length; j++) {
        const b = bodies[j]
        if (!b || b.away) continue
        if (size(b.x - a.x, b.y - a.y) < Math.SQRT2)
          this.touch(a, b, (i + 1) * 1e3 + j)
      }
    }
  }

  private edges(a: Body, index: number) {
    const reach = HALF * Math.SQRT2
    const wall = this.width / 2
    if (a.y + reach < 0 && Math.abs(a.x) + reach < wall) return
    for (const [end, at] of cornersOf(a).entries()) {
      const key = -(index * 16 + end * 4)
      const [x, y] = at
      if (y > 0) this.add({ key: key - 1, a, way: [0, 1], at, depth: y })
      if (x < -wall)
        this.add({ key: key - 2, a, way: [-1, 0], at, depth: -wall - x })
      if (x > wall)
        this.add({ key: key - 3, a, way: [1, 0], at, depth: x - wall })
    }
  }

  /** Two squares touch when no side of either has the other one outside. */
  private touch(a: Body, b: Body, pair: number) {
    const reach =
      HALF +
      HALF *
        (Math.abs(a.cos * b.cos + a.sin * b.sin) +
          Math.abs(a.cos * b.sin - a.sin * b.cos))
    let gap = -Infinity
    let side = 0
    let nx = 0
    let ny = 0
    for (let index = 0; index < 4; index++) {
      const { cos, sin } = index < 2 ? a : b
      const [x, y] = index % 2 ? [-sin, cos] : [cos, sin]
      const distance = (b.x - a.x) * x + (b.y - a.y) * y
      const space = Math.abs(distance) - reach
      if (space > 0) return
      // Keep to one side when two are as good, or contacts would come and go.
      if (space > gap + 0.005 || index === 0) {
        gap = space
        side = index
        nx = distance < 0 ? -x : x
        ny = distance < 0 ? -y : y
      }
    }

    const [fixed, other] = side < 2 ? [a, b] : [b, a]
    const way = side < 2 ? 1 : -1
    const [fx, fy] = [nx * way, ny * way]
    const right = -fx * other.cos - fy * other.sin
    const down = fx * other.sin - fy * other.cos
    // Edge 0 faces right, 1 down, 2 left and 3 up.
    const flat = Math.abs(right) > Math.abs(down)
    const edge = (flat ? 0 : 1) + ((flat ? right : down) > 0 ? 0 : 2)
    const one = corner(other, (edge + 1) % 4)
    const two = corner(other, (edge + 2) % 4)
    const along = ([x, y]: Vector) => (x - fixed.x) * -fy + (y - fixed.y) * fx
    for (const [end, from, to] of [
      [0, one, two],
      [1, two, one]
    ] as const) {
      const [x, y] = from
      const at = along(from)
      const span = along(to) - at
      // What reaches past the side it touches gets cut off there.
      const kept = clamp(at, -HALF, HALF)
      const share = Math.abs(span) < 1e-9 ? 0 : (kept - at) / span
      if (share < 0 || share > 1) continue
      const px = x + (to[0] - x) * share
      const py = y + (to[1] - y) * share
      const depth = HALF - ((px - fixed.x) * fx + (py - fixed.y) * fy)
      const key = pair * 32 + side * 8 + edge * 2 + end
      if (depth >= 0)
        this.add({ key, a, b, way: [nx, ny], at: [px, py], depth })
    }
  }
}
