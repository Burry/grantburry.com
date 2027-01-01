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
export interface Body {
  x: number
  y: number
  /** The way it is turned. */
  cos: number
  sin: number
  vx: number
  vy: number
  spin: number
  /** Takes no part, while something else moves it or it is out of sight. */
  away: boolean
}

interface Contact {
  key: number
  a: Body
  /** The floor and the walls are not bodies. */
  b: Body | undefined
  /** From a to b. */
  nx: number
  ny: number
  ax: number
  ay: number
  bx: number
  by: number
  push: number
  drag: number
  target: number
  massN: number
  massT: number
}

type Vector = readonly [x: number, y: number]

export const STEP = 1 / 120
const HALF = 0.5
/** Of a square block that weighs 1. */
const INERTIA = 1 / 6
const GRAVITY = 30
const FRICTION = 0.9
const ROUNDS = 14
/** How much blocks may overlap, and how fast more than that is undone. */
const SLOP = 0.015
const CORRECTION = 0.12 / STEP
/** Slower than this, blocks are held back until they stop. */
const SLOW = 0.6
const STILL = 0.07
/** How far from it a sweep is felt. */
const REACH = 1.4
/** How long everything has to be still before it counts as at rest. */
const REST = 0.35

const size = (x: number, y: number, z = 0) => Math.sqrt(x * x + y * y + z * z)

/** Clockwise from the top left, as long as the body is upright. */
const corner = (body: Body, index: number) => {
  const cos = body.cos * HALF
  const sin = body.sin * HALF
  const sx = index === 1 || index === 2 ? 1 : -1
  const sy = index > 1 ? 1 : -1
  return [body.x + sx * cos - sy * sin, body.y + sx * sin + sy * cos] as const
}

export const cornersOf = (body: Body) =>
  [0, 1, 2, 3].map((index) => corner(body, index))

export class World {
  /** Blocks can leave through the floor while it is open. */
  open = false
  private contacts = new Map<number, Contact>()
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
      const along = Math.min(Math.max((px * dx + py * dy) / length, 0), 1)
      const [x, y] = [px - dx * along, py - dy * along]
      const near = 1 - size(x, y) / REACH
      if (near <= 0) continue
      body.vx += (vx - body.vx) * near
      body.vy += (vy - body.vy) * near
      // Off centre, it also turns them.
      body.spin += (y * vx - x * vy) * near
      this.still = 0
    }
  }

  step() {
    const before = this.contacts
    this.contacts = new Map()
    this.findContacts()
    for (const body of this.bodies) if (!body.away) body.vy += GRAVITY * STEP
    for (const contact of this.contacts.values())
      this.prepare(contact, before.get(contact.key))
    for (let round = 0; round < ROUNDS; round++)
      for (const contact of this.contacts.values()) solve(contact)

    let moving = false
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

  private add(
    key: number,
    a: Body,
    b: Body | undefined,
    [nx, ny]: readonly [number, number],
    [x, y]: readonly [number, number],
    depth: number
  ) {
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

  private edges(body: Body, index: number) {
    const reach = HALF * Math.SQRT2
    const wall = this.width / 2
    if (body.y + reach < 0 && Math.abs(body.x) + reach < wall) return
    for (const [at, [x, y]] of cornersOf(body).entries()) {
      const key = -(index * 16 + at * 4)
      if (y > 0 && !this.open)
        this.add(key - 1, body, undefined, [0, 1], [x, y], y)
      if (x < -wall)
        this.add(key - 2, body, undefined, [-1, 0], [x, y], -wall - x)
      if (x > wall) this.add(key - 3, body, undefined, [1, 0], [x, y], x - wall)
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

    // The side of one block, and the edge of the other that faces it most.
    const [fixed, other] = side < 2 ? [a, b] : [b, a]
    const way = side < 2 ? 1 : -1
    const [fx, fy] = [nx * way, ny * way]
    const right = -fx * other.cos - fy * other.sin
    const down = fx * other.sin - fy * other.cos
    // Edge 0 faces right, 1 down, 2 left and 3 up.
    const flat = Math.abs(right) > Math.abs(down)
    const edge = (flat ? 0 : 1) + ((flat ? right : down) > 0 ? 0 : 2)
    const ends = [
      corner(other, (edge + 1) % 4),
      corner(other, (edge + 2) % 4)
    ] as const
    const along = ends.map(
      ([x, y]) => (x - fixed.x) * -fy + (y - fixed.y) * fx
    ) as [number, number]
    for (const end of [0, 1] as const) {
      const [x, y] = ends[end]
      const [ox, oy] = ends[1 - end] ?? ends[0]
      const at = along[end]
      const kept = Math.max(-HALF, Math.min(HALF, at))
      const span = along[1 - end]! - at
      const share = Math.abs(span) < 1e-9 ? 0 : (kept - at) / span
      if (share < 0 || share > 1) continue
      const px = x + (ox - x) * share
      const py = y + (oy - y) * share
      const depth = HALF - ((px - fixed.x) * fx + (py - fixed.y) * fy)
      if (depth < 0) continue
      this.add(
        pair * 32 + side * 8 + edge * 2 + end,
        a,
        b,
        [nx, ny],
        [px, py],
        depth
      )
    }
  }

  private prepare(contact: Contact, last: Contact | undefined) {
    const { b, nx, ny, ax, ay, bx, by } = contact
    const mass = (x: number, y: number) => {
      const armA = ax * y - ay * x
      const armB = bx * y - by * x
      return (
        1 /
        (1 + (armA * armA) / INERTIA + (b ? 1 + (armB * armB) / INERTIA : 0))
      )
    }
    contact.massN = mass(nx, ny)
    contact.massT = mass(-ny, nx)
    if (!last) return
    contact.push = last.push
    contact.drag = last.drag
    kick(
      contact,
      nx * last.push - ny * last.drag,
      ny * last.push + nx * last.drag
    )
  }
}

/** How fast b moves away from a, in some direction. */
function along({ a, b, ax, ay, bx, by }: Contact, x: number, y: number) {
  const vx = (b ? b.vx - b.spin * by : 0) - (a.vx - a.spin * ay)
  const vy = (b ? b.vy + b.spin * bx : 0) - (a.vy + a.spin * ax)
  return vx * x + vy * y
}

function kick({ a, b, ax, ay, bx, by }: Contact, x: number, y: number) {
  a.vx -= x
  a.vy -= y
  a.spin -= (ax * y - ay * x) / INERTIA
  if (!b) return
  b.vx += x
  b.vy += y
  b.spin += (bx * y - by * x) / INERTIA
}

function solve(contact: Contact) {
  const { nx, ny, massN, massT, target } = contact
  const push = Math.max(
    0,
    contact.push + massN * (target - along(contact, nx, ny))
  )
  kick(contact, nx * (push - contact.push), ny * (push - contact.push))
  contact.push = push

  const most = FRICTION * push
  const drag = Math.max(
    -most,
    Math.min(most, contact.drag - massT * along(contact, -ny, nx))
  )
  kick(contact, -ny * (drag - contact.drag), nx * (drag - contact.drag))
  contact.drag = drag
}
