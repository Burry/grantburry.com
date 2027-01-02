import { all, observe, whenNear } from '@/lib/island'
import { createLoop } from '@/lib/loop'
import { clamp, damp } from '@/lib/math'
import { onDensity } from '@/lib/media'
import { moves } from '@/lib/motion'
import { motionChange } from '@/lib/signals'

import { type Body, quarterOf, STEP, type Vector, without } from './body'
import { dropOf, worldOf } from './drop'
import { followHand } from './hand'
import { drawSides } from './sides'
import { World } from './world'

/** How much light the sides of a block get, picked up or not. */
const LIT = 0.75
const UNLIT = 0.42
/** How fast blocks fly to their seat and back, and how fast the rest fades. */
const EAGER = 9
const FADE = 12
/** How much of it has to be on screen to see them land. */
const ENOUGH = 0.3
/** The longest step between two frames, in seconds. */
const LONGEST = 1 / 24
/** How many steps it thinks ahead in a frame, which hardly takes any time. */
const AHEAD = 12

interface Seat {
  x: number
  y: number
  size: number
}

interface Block {
  element: HTMLElement
  name: string
  body: Body
  size: number
  /** The quarter turn that its side with the icon makes up for. */
  quarter: Vector
  /** From 0 for out of sight to 1. */
  shown: number
  /** How it looks in the page right now. */
  pose: string
  /** Where it goes while it is picked up. */
  seat: Seat | undefined
  /** How it lay in the pile, until it is back there. */
  home: Body | undefined
}

const nobody = ([cos, sin]: Vector = [1, 0]): Body => ({
  x: 0,
  y: 0,
  cos,
  sin,
  vx: 0,
  vy: 0,
  spin: 0,
  away: true
})

const angleOf = ([cos, sin]: Vector) => Math.atan2(sin, cos)

/**
 * Connects the physics to the blocks in the page, which are buttons. A canvas
 * under them has their sides. Positions are in `em`, and one of those is a block.
 */
export function mountPile(
  root: HTMLElement,
  canvas: HTMLCanvasElement,
  signal: AbortSignal
) {
  const context = canvas.getContext('2d')
  // The page lists them from the top, and they fall from the bottom up.
  const blocks = all(root, '[data-block]')
    .toReversed()
    .map((element): Block => ({
      element,
      name: element.dataset.block ?? '',
      body: nobody(),
      size: 1,
      quarter: [1, 0],
      shown: 1,
      pose: '',
      seat: undefined,
      home: undefined
    }))
  const world = new World(
    blocks.map(({ body }) => body),
    0
  )
  /** One block, in CSS pixels. */
  let unit = 1
  let late = 0
  let begun = false
  let visible = false
  /** The same pile, which gets to its end first. */
  let ahead: World | undefined

  const picked = () => blocks.some(({ seat }) => seat)
  /** The pile stands still until everything is back. */
  const frozen = () => blocks.some(({ home }) => home)

  function measure() {
    const before = world.width
    // It ends with a unit, which `Number` refuses.
    // oxlint-disable-next-line unicorn/prefer-number-coercion
    unit = Number.parseFloat(getComputedStyle(root).fontSize) || 1
    // A border or a rounded pixel must not send a pile somewhere else.
    world.width = Math.round((root.clientWidth / unit) * 4) / 4
    return before !== world.width
  }

  function seatOf(name: string): Seat | undefined {
    const seat = root.querySelector(`[data-seat="${CSS.escape(name)}"]`)
    if (!seat) return
    const box = seat.getBoundingClientRect()
    const frame = root.getBoundingClientRect()
    const floor = frame.y + root.clientTop + root.clientHeight
    return {
      x: (box.x + box.width / 2 - frame.x - frame.width / 2) / unit,
      y: (box.y + box.height / 2 - floor) / unit,
      size: box.width / unit
    }
  }

  /** Finds out how it ends, and puts every icon on the side that will be up. */
  function foresee(steps?: number) {
    ahead ??= worldOf(blocks.length, world.width)
    const isDone = ahead.settle(steps)
    for (const [index, body] of ahead.bodies.entries()) {
      const block = blocks[index]
      if (block) block.quarter = quarterOf(body)
    }
    return isDone
  }

  function drop() {
    foresee()
    const bodies = dropOf(blocks.length, world.width)
    for (const [index, { body }] of blocks.entries())
      Object.assign(body, bodies[index])
    world.wake()
  }

  /** The same end, without getting there. */
  function settle() {
    foresee()
    for (const [index, block] of blocks.entries()) {
      const { body, seat, quarter } = block
      Object.assign(body, ahead?.bodies[index])
      block.home = seat && { ...body }
      if (seat) Object.assign(body, nobody(quarter), { x: seat.x, y: seat.y })
      block.size = seat?.size ?? 1
      block.shown = seat || !picked() ? 1 : 0
    }
  }

  function paint() {
    for (const block of blocks) {
      const { element, body, size, shown, seat, quarter } = block
      const turn = without(body, quarter)
      const [x, y, cos, sin, back] = [body.x, body.y, ...turn, -turn[1]].map(
        (value) => value.toFixed(4)
      )
      const transform = `translate(${x}em, ${y}em) matrix(${cos}, ${sin}, ${back}, ${cos}, 0, 0)`
      const gone = picked() && !seat
      // Scrolling only changes the sides, and there are a lot of blocks.
      const pose = [transform, size.toFixed(4), shown.toFixed(3), gone].join(
        ' '
      )
      if (pose === block.pose) continue
      block.pose = pose
      element.style.transform = transform
      element.style.setProperty('--size', size.toFixed(4))
      element.style.opacity = shown.toFixed(3)
      element.toggleAttribute('data-gone', gone)
    }
  }

  function paintSides() {
    if (!context) return
    drawSides(
      context,
      blocks
        .filter(({ shown }) => shown > 0)
        .map(({ body, size, shown, element }) => ({
          body,
          size,
          shown,
          light: element.matches('[aria-pressed="true"], [data-held]')
            ? LIT
            : UNLIT
        })),
      { unit, still: !moves() }
    )
  }

  /** Takes blocks to their seat or back home, and shows or hides the rest. */
  function lift(dt: number) {
    let moving = false
    for (const block of blocks) {
      const { body, seat, home, quarter } = block
      const light = seat || !picked() ? 1 : 0
      const faded = Math.abs(light - block.shown) < 0.01
      block.shown = faded ? light : damp(block.shown, light, FADE, dt)
      moving ||= !faded
      const to = seat ?? home
      if (!to) continue
      const size = seat?.size ?? 1
      const turned = angleOf(without(body, quarter))
      const turn = seat || !home ? 0 : angleOf(without(home, quarter))
      const left =
        Math.hypot(to.x - body.x, to.y - body.y, size - block.size) +
        Math.abs(turn - turned)
      if (left < 0.002) {
        block.size = size
        if (seat) {
          Object.assign(body, nobody(quarter), { x: to.x, y: to.y })
        } else {
          Object.assign(body, home)
          block.home = undefined
        }
        continue
      }
      moving = true
      const angle = damp(turned, turn, EAGER, dt)
      block.size = damp(block.size, size, EAGER, dt)
      body.x = damp(body.x, to.x, EAGER, dt)
      body.y = damp(body.y, to.y, EAGER, dt)
      const [along, down] = quarter
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
      body.cos = cos * along - sin * down
      body.sin = sin * along + cos * down
    }
    return moving
  }

  function draw(passed: number) {
    if (!visible) {
      delete root.dataset.moving
      return false
    }
    let moving = false
    if (begun && moves()) {
      const dt = Math.min(passed, LONGEST)
      moving = lift(dt)
      if (!frozen() && !world.resting) {
        for (late += dt; late >= STEP; late -= STEP) world.step()
        moving ||= !world.resting
      }
    }
    if (begun) paint()
    paintSides()
    root.toggleAttribute('data-moving', moving)
    return moving
  }
  const invalidate = createLoop(draw, signal)
  const think = createLoop(() => !begun && !foresee(AHEAD), signal)

  function begin() {
    if (begun) return
    begun = true
    delete root.dataset.waiting
    measure()
    if (moves()) drop()
    else settle()
  }

  function resize() {
    if (measure()) ahead = undefined
    for (const block of blocks)
      if (block.seat) block.seat = seatOf(block.name) ?? block.seat
    if (begun && !moves()) settle()
    if (begun) world.wake()
    invalidate()
  }

  observe(new ResizeObserver(resize), [root], signal)
  onDensity(invalidate, signal)
  observe(
    new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1)
        visible = entry?.isIntersecting ?? false
        if (entry && entry.intersectionRatio >= ENOUGH) begin()
        invalidate()
      },
      { threshold: [0, ENOUGH] }
    ),
    [root],
    signal
  )
  // Working out how it ends takes a moment, which nobody sees from here.
  whenNear(root, () => (moves() ? think() : begin()), signal)
  window.addEventListener('scroll', invalidate, { signal, passive: true })
  followHand(
    root,
    world,
    {
      bodyOf: (element) =>
        blocks.find((block) => block.element === element)?.body,
      place({ clientX, clientY }) {
        const box = root.getBoundingClientRect()
        const wall = world.width / 2
        return [
          clamp((clientX - box.x - box.width / 2) / unit, -wall, wall),
          clamp((clientY - box.bottom) / unit, -box.height / unit, 0)
        ]
      },
      isFree: () => begun && moves() && !frozen(),
      onMove: invalidate
    },
    signal
  )
  motionChange.on(() => {
    if (begun && !moves()) settle()
    invalidate()
  }, signal)
  if (moves()) root.dataset.waiting = ''

  return {
    /** Picks these up while the rest steps aside, or puts them back. */
    hold(names: readonly string[]) {
      if (!picked() && names.length === 0) return
      measure()
      if (!begun) {
        begun = true
        delete root.dataset.waiting
        settle()
      }
      for (const block of blocks) {
        block.seat = names.includes(block.name) ? seatOf(block.name) : undefined
        if (block.seat) block.home ??= { ...block.body }
      }
      if (!moves()) settle()
      invalidate()
    }
  }
}
