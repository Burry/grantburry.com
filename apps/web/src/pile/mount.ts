import { observe, onEnd } from '@/lib/island'
import { damp } from '@/lib/math'
import { getSettings } from '@/lib/settings'
import { on } from '@/lib/signals'

import { dropOf, planFor, restOf } from './drop'
import { drawSides } from './sides'
import { type Body, STEP, World } from './world'

/** How much light the sides of a block get, picked up or not. */
const LIT = 0.75
const UNLIT = 0.42
/** A pointer slower than this, in blocks a second, only wants to click. */
const CAREFUL = 8
const GRIP = 0.45
const FASTEST = 13
/** How fast blocks fly to their seat and back, and how fast the rest fades. */
const EAGER = 9
const FADE = 12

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
  /** From 0 for out of sight to 1. */
  shown: number
  /** When it lets go, in steps. */
  start: number
  /** Where it goes while it is picked up. */
  seat?: Seat
  /** How it lay in the pile, until it is back there. */
  home?: Body
}

const nobody = (): Body => ({
  x: 0,
  y: 0,
  cos: 1,
  sin: 0,
  vx: 0,
  vy: 0,
  spin: 0,
  away: true
})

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
  const blocks = Array.from(root.querySelectorAll<HTMLElement>('[data-block]'))
    .toReversed()
    .map((element): Block => ({
      element,
      name: element.dataset.block ?? '',
      body: nobody(),
      size: 1,
      shown: 1,
      start: 0
    }))
  const world = new World(
    blocks.map(({ body }) => body),
    0
  )
  /** One block, in CSS pixels. */
  let unit = 1
  let step = 0
  let late = 0
  let last = 0
  let request = 0
  let begun = false
  let visible = false
  let rested: readonly Body[] = []
  const pointer = { x: 0, y: 0, time: 0 }

  const motion = () => getSettings().motion
  const picked = () => blocks.some(({ seat }) => seat)
  /** The pile stands still until everything is back. */
  const frozen = () => blocks.some(({ home }) => home)
  const falling = () => !world.resting || blocks.some(({ body }) => body.away)

  function measure() {
    const before = world.width
    unit = Number.parseFloat(getComputedStyle(root).fontSize) || 1
    // A border or a rounded pixel must not send a pile somewhere else.
    world.width = Math.round((root.clientWidth / unit) * 4) / 4
    const scale = devicePixelRatio
    canvas.width = Math.round(canvas.clientWidth * scale)
    canvas.height = Math.round(canvas.clientHeight * scale)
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

  function drop() {
    const plan = dropOf(blocks.length, planFor(world.width))
    for (const [index, block] of blocks.entries()) {
      Object.assign(block.body, plan.bodies[index])
      block.size = 1
      block.start = step + (plan.starts[index] ?? 0)
    }
    world.wake()
  }

  /** The same end, without getting there. */
  function settle() {
    if (rested.length === 0)
      rested = restOf(blocks.length, world.width).bodies.map((body) => ({
        ...body
      }))
    for (const [index, block] of blocks.entries()) {
      const { body, seat } = block
      Object.assign(body, rested[index])
      block.home = seat && { ...body }
      if (seat) Object.assign(body, nobody(), { x: seat.x, y: seat.y })
      block.size = seat?.size ?? 1
      block.shown = seat || !picked() ? 1 : 0
      block.start = 0
    }
  }

  function paint() {
    for (const { element, body, size, shown, seat } of blocks) {
      const [x, y, cos, sin] = [body.x, body.y, body.cos, body.sin].map(
        (value) => value.toFixed(4)
      )
      element.style.transform = `translate(${x}em, ${y}em) matrix(${cos}, ${sin}, ${(-body.sin).toFixed(4)}, ${cos}, 0, 0)`
      element.style.setProperty('--size', size.toFixed(4))
      element.style.opacity = shown.toFixed(3)
      element.toggleAttribute('data-gone', picked() && !seat)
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
          light: element.ariaPressed === 'true' ? LIT : UNLIT
        })),
      { unit, still: !motion() }
    )
  }

  function advance() {
    for (const { body, start } of blocks)
      if (body.away && step >= start) {
        body.away = false
        world.wake()
      }
    world.step()
    step += 1
  }

  /** Takes blocks to their seat or back home, and shows or hides the rest. */
  function lift(dt: number) {
    let moving = false
    for (const block of blocks) {
      const { body, seat, home } = block
      const light = seat || !picked() ? 1 : 0
      const faded = Math.abs(light - block.shown) < 0.01
      block.shown = faded ? light : damp(block.shown, light, FADE, dt)
      moving ||= !faded
      const to = seat ?? home
      if (!to) continue
      const size = seat?.size ?? 1
      const turned = Math.atan2(body.sin, body.cos)
      const turn = seat || !home ? 0 : Math.atan2(home.sin, home.cos)
      const left =
        Math.hypot(to.x - body.x, to.y - body.y, size - block.size) +
        Math.abs(turn - turned)
      if (left < 0.002) {
        block.size = size
        if (seat) Object.assign(body, nobody(), { x: to.x, y: to.y })
        else {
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
      body.cos = Math.cos(angle)
      body.sin = Math.sin(angle)
    }
    return moving
  }

  function frame(now: number) {
    request = 0
    const dt = Math.min((now - last) / 1000, 1 / 24)
    last = now
    let moving = false
    if (begun && motion()) {
      moving = lift(dt)
      if (!frozen() && falling()) {
        for (late += dt; late >= STEP; late -= STEP) advance()
        moving ||= falling()
      }
    }
    if (begun) paint()
    paintSides()
    root.toggleAttribute('data-moving', moving)
    if (moving) invalidate()
  }

  function invalidate() {
    if (request || !visible || signal.aborted) return
    if (!root.hasAttribute('data-moving')) last = performance.now()
    request = requestAnimationFrame(frame)
  }

  function begin() {
    if (begun) return
    begun = true
    root.removeAttribute('data-waiting')
    measure()
    if (motion()) drop()
    else settle()
  }

  function resize() {
    if (measure()) rested = []
    for (const block of blocks)
      if (block.seat) block.seat = seatOf(block.name) ?? block.seat
    if (begun && !motion()) settle()
    if (begun) world.wake()
    invalidate()
  }

  observe(new ResizeObserver(resize), [root], signal)
  observe(
    new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1)
        visible = Boolean(entry?.isIntersecting)
        // Something has to be there to see them land.
        if (entry && entry.intersectionRatio >= 0.3) begin()
        if (visible) invalidate()
      },
      { threshold: [0, 0.3] }
    ),
    [root],
    signal
  )
  window.addEventListener('scroll', invalidate, { signal, passive: true })
  root.addEventListener(
    'pointermove',
    ({ clientX, clientY, timeStamp }) => {
      const box = root.getBoundingClientRect()
      const x = (clientX - box.x - box.width / 2) / unit
      const y = (clientY - box.bottom) / unit
      const from = [pointer.x, pointer.y] as const
      const dt = (timeStamp - pointer.time) / 1000
      Object.assign(pointer, { x, y, time: timeStamp })
      if (!motion() || picked() || dt <= 0 || dt > 0.1) return
      const way = [(x - from[0]) / dt, (y - from[1]) / dt] as const
      const speed = Math.hypot(...way)
      if (speed < CAREFUL) return
      const part = Math.min(speed * GRIP, FASTEST) / speed
      world.sweep(from, [x, y], [way[0] * part, way[1] * part])
      invalidate()
    },
    { signal, passive: true }
  )
  on(
    'settings',
    () => {
      if (begun && !motion()) settle()
      invalidate()
    },
    signal
  )
  onEnd(signal, () => cancelAnimationFrame(request))
  if (motion()) root.setAttribute('data-waiting', '')

  return {
    /** Picks these up while the rest steps aside, or puts them back. */
    hold(names: readonly string[]) {
      if (!picked() && names.length === 0) return
      measure()
      if (!begun) {
        begun = true
        root.removeAttribute('data-waiting')
        settle()
      }
      for (const block of blocks) {
        block.seat = names.includes(block.name) ? seatOf(block.name) : undefined
        if (block.seat) block.home ??= { ...block.body }
      }
      if (!motion()) settle()
      invalidate()
    }
  }
}
