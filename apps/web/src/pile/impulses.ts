import { clamp } from '@/lib/math'

import { type Body, STEP, type Vector } from './body'

// How hard blocks push, rub and pull. Each step asks several times, until
// everything agrees.

/** Where two bodies push each other apart, or one the floor or a wall. */
export interface Contact {
  key: number
  a: Body
  b: Body | undefined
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

/** What someone holds. */
export interface Grip {
  body: Body
  /** Where they took it, on the block as if that were upright. */
  at: Vector
  /** Where they want that to be. */
  to: Vector
}

/** A grip during one step. */
interface Pull {
  body: Body
  ax: number
  ay: number
  /** How fast the point should move, and the impulses that took so far. */
  vx: number
  vy: number
  x: number
  y: number
}

/** How hard a block is to turn, for each bit of its weight. */
const INERTIA = 1 / 6
const FRICTION = 0.5
/** How fast a block follows a hand, and how hard that pulls. */
const FOLLOW = 30
const PULL = 600 * STEP

export function pullOf({ body, at: [x, y], to }: Grip): Pull {
  const { cos, sin } = body
  const ax = x * cos - y * sin
  const ay = x * sin + y * cos
  return {
    body,
    ax,
    ay,
    vx: (to[0] - body.x - ax) * FOLLOW,
    vy: (to[1] - body.y - ay) * FOLLOW,
    x: 0,
    y: 0
  }
}

/** Leads the point that someone holds to their hand, as hard as they can. */
export function pull(hand: Pull) {
  const { body, ax, ay } = hand
  const heavy = (arm: number) => 1 + (arm * arm) / INERTIA
  const gapX = hand.vx - body.vx + body.spin * ay
  const x = clamp(hand.x + gapX / heavy(ay), -PULL, PULL)
  body.vx += x - hand.x
  body.spin -= ((x - hand.x) * ay) / INERTIA
  hand.x = x
  const gapY = hand.vy - body.vy - body.spin * ax
  const y = clamp(hand.y + gapY / heavy(ax), -PULL, PULL)
  body.vy += y - hand.y
  body.spin += ((y - hand.y) * ax) / INERTIA
  hand.y = y
}

/** Works out how heavy a contact feels, and starts with the last impulses. */
export function prepare(contact: Contact, last: Contact | undefined) {
  const { b, nx, ny, ax, ay, bx, by } = contact
  const mass = (x: number, y: number) => {
    const armA = ax * y - ay * x
    const armB = bx * y - by * x
    const other = b ? 1 + (armB * armB) / INERTIA : 0
    return 1 / (1 + (armA * armA) / INERTIA + other)
  }
  contact.massN = mass(nx, ny)
  contact.massT = mass(-ny, nx)
  if (!last) return
  const { push, drag } = last
  contact.push = push
  contact.drag = drag
  kick(contact, nx * push - ny * drag, ny * push + nx * drag)
}

/** How fast b moves away from a in one direction, where they touch. */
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

export function solve(contact: Contact) {
  const { nx, ny, massN, massT, target } = contact
  const push = Math.max(
    0,
    contact.push + massN * (target - along(contact, nx, ny))
  )
  kick(contact, nx * (push - contact.push), ny * (push - contact.push))
  contact.push = push

  const most = FRICTION * push
  const drag = clamp(
    contact.drag - massT * along(contact, -ny, nx),
    -most,
    most
  )
  kick(contact, -ny * (drag - contact.drag), nx * (drag - contact.drag))
  contact.drag = drag
}
