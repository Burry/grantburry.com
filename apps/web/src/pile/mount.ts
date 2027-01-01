import { getSettings, onSettings } from '@/lib/settings'

import { dropOf, planFor, restOf } from './drop'
import { type Body, cornersOf, STEP, World } from './world'

/** How far the sides of a block go back, in blocks. Larger ones go less far
 * for their size, or there would be more side than front. */
const DEPTH = 0.8
/** How much faster everything falls when it comes back. */
const AGAIN = 1.7
/** A pointer slower than this, in blocks a second, only wants to click. */
const CAREFUL = 8
/** What it passes on, and the most that anything gets. */
const GRIP = 0.45
const FASTEST = 13
/** How fast a block is thrown back up, in blocks a second. */
const THROW = 26
/** How quickly a block gets to its place in a detail view. */
const EAGER = 9

const damp = (from: number, to: number, dt: number) =>
  to + (from - to) * Math.exp(-EAGER * dt)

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
  /** When it lets go, in steps. */
  start: number
  /** Where it goes while it is picked up. */
  seat?: Seat
  /** On its way out of the top, to fall along with the others again. */
  thrown: boolean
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
 * Connects the physics to the blocks in the page. Every block is a button that
 * the browser draws, and a canvas under all of them has their sides. Positions
 * are in `em`, and one of those is a block.
 */
export function mountPile(root: HTMLElement, canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d')
  // The page lists them from the top, and they fall from the bottom up.
  const blocks = Array.from(root.querySelectorAll<HTMLElement>('[data-block]'))
    .toReversed()
    .map((element): Block => ({
      element,
      name: element.dataset.block ?? '',
      body: nobody(),
      size: 1,
      start: 0,
      thrown: false
    }))
  const world = new World(
    blocks.map(({ body }) => body),
    0
  )
  /** One block, in CSS pixels. */
  let unit = 1
  let step = 0
  let late = 0
  let pace = 1
  let last = 0
  let request = 0
  let begun = false
  let visible = false
  let rested: readonly Body[] = []
  const pointer = { x: 0, y: 0, time: 0 }

  const motion = () => getSettings().motion
  const picked = () => blocks.some(({ seat }) => seat)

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
    world.open = false
    world.wake()
  }

  /** The same end, without getting there. */
  function settle() {
    if (rested.length === 0)
      rested = restOf(blocks.length, world.width).bodies.map((body) => ({
        ...body
      }))
    for (const [index, block] of blocks.entries()) {
      if (block.seat) {
        const { x, y, size } = block.seat
        Object.assign(block.body, nobody(), { x, y })
        block.size = size
      } else {
        Object.assign(block.body, rested[index], { away: picked() })
        block.size = 1
      }
      block.start = 0
      block.thrown = false
    }
    world.open = picked()
  }

  const hidden = ({ seat, thrown, body, start }: Block) =>
    !seat && !thrown && body.away && (world.open || step >= start)

  function paint() {
    for (const block of blocks) {
      const { element, body, size } = block
      const [x, y, cos, sin] = [body.x, body.y, body.cos, body.sin].map(
        (value) => value.toFixed(4)
      )
      element.style.transform = `translate(${x}em, ${y}em) matrix(${cos}, ${sin}, ${(-body.sin).toFixed(4)}, ${cos}, 0, 0)`
      element.style.setProperty('--size', size.toFixed(4))
      element.toggleAttribute('data-gone', hidden(block))
    }
  }

  /** The sides go back to the vanishing point of the corridor. */
  function paintSides() {
    if (!context) return
    const { clientWidth, clientHeight } = document.documentElement
    const box = canvas.getBoundingClientRect()
    const scale = canvas.width / box.width
    context.setTransform(scale, 0, 0, scale, 0, 0)
    context.clearRect(0, 0, box.width, box.height)
    const eye = {
      x: clientWidth / 2 - box.x,
      y: motion() ? clientHeight / 2 - box.y : -box.height / 4,
      z: Math.max(clientWidth, clientHeight) * 0.75
    }
    const shown = blocks
      .filter((block) => !hidden(block) && block.element.dataset.gone !== '')
      .map((block) => {
        const x = box.width / 2 + block.body.x * unit
        const y = box.height + block.body.y * unit
        return { ...block, x, y, far: Math.hypot(x - eye.x, y - eye.y) }
      })
      // A side can only be covered by a block that is closer to that point.
      .toSorted((a, b) => b.far - a.far)
    for (const { body, size, x, y, element } of shown) {
      const back = eye.z / (eye.z + Math.sqrt(size) * unit * DEPTH)
      const corners = cornersOf(body).map(
        ([cx, cy]) =>
          [
            x + (cx - body.x) * size * unit,
            y + (cy - body.y) * size * unit
          ] as const
      )
      const light = 'pressed' in element.dataset ? 0.75 : 0.42
      for (const [index, from] of corners.entries()) {
        const to = corners[(index + 1) % 4] ?? from
        const facing =
          (eye.x - from[0]) * (to[1] - from[1]) -
          (eye.y - from[1]) * (to[0] - from[0])
        if (facing <= 0) continue
        const behind = ([px, py]: readonly [number, number]) =>
          [eye.x + (px - eye.x) * back, eye.y + (py - eye.y) * back] as const
        const [start, end] = [behind(from), behind(to)]
        const fade = context.createLinearGradient(
          (from[0] + to[0]) / 2,
          (from[1] + to[1]) / 2,
          (start[0] + end[0]) / 2,
          (start[1] + end[1]) / 2
        )
        fade.addColorStop(0, `rgb(255 255 255 / ${light})`)
        fade.addColorStop(1, `rgb(255 255 255 / ${light * 0.08})`)
        context.beginPath()
        context.moveTo(...from)
        context.lineTo(...to)
        context.lineTo(...end)
        context.lineTo(...start)
        context.closePath()
        context.fillStyle = '#000'
        context.fill()
        context.fillStyle = fade
        context.fill()
      }
    }
  }

  function advance() {
    for (const { body, seat, start } of blocks)
      if (!seat && !world.open && body.away && step >= start) {
        body.away = false
        world.wake()
      }
    world.step()
    step += 1
    if (!world.open) return
    for (const { body } of blocks) if (body.y > 2) body.away = true
    // Once everything has left, it can all come back, in the same order.
    if (!picked() && blocks.every(({ body, thrown }) => body.away && !thrown)) {
      pace = AGAIN
      drop()
    }
  }

  /** Takes picked up blocks a little closer to their place. */
  function lift(dt: number) {
    let moving = false
    for (const block of blocks) {
      const { body, seat, thrown } = block
      if (thrown) {
        body.y -= THROW * dt
        block.thrown = body.y > -root.clientHeight / unit - block.size
      }
      const to = seat ?? { x: body.x, y: body.y, size: 1 }
      if (!seat && block.size === 1) continue
      const turn = Math.atan2(body.sin, body.cos)
      const left =
        Math.hypot(to.x - body.x, to.y - body.y, to.size - block.size) +
        (seat ? Math.abs(turn) : 0)
      const near = left < 0.002
      moving ||= !near
      block.size = near ? to.size : damp(block.size, to.size, dt)
      if (!seat) continue
      const angle = near ? 0 : damp(turn, 0, dt)
      body.x = near ? to.x : damp(body.x, to.x, dt)
      body.y = near ? to.y : damp(body.y, to.y, dt)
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
      for (late += dt * pace; late >= STEP; late -= STEP) advance()
      const lifting = lift(dt)
      const waiting =
        !picked() && (world.open || blocks.some(({ body }) => body.away))
      moving = lifting || waiting || !world.resting
    }
    if (begun) paint()
    paintSides()
    root.toggleAttribute('data-moving', moving)
    if (moving) invalidate()
  }

  function invalidate() {
    if (request || !visible) return
    // The time since the last frame means nothing after a rest.
    if (!root.hasAttribute('data-moving')) last = performance.now()
    request = requestAnimationFrame(frame)
  }

  function begin() {
    if (begun) return
    begun = true
    root.removeAttribute('data-waiting')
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

  const events = new AbortController()
  const { signal } = events
  const sizes = new ResizeObserver(resize)
  sizes.observe(root)
  const views = new IntersectionObserver(
    ([entry]) => {
      visible = Boolean(entry?.isIntersecting)
      // Something has to be there to see them land.
      if (entry && entry.intersectionRatio >= 0.3) begin()
      if (visible) invalidate()
    },
    { threshold: [0, 0.3] }
  )
  views.observe(root)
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
  const stop = onSettings(() => {
    if (begun && !motion()) settle()
    invalidate()
  })
  if (motion()) root.setAttribute('data-waiting', '')

  return {
    /** Picks these up and lets the rest fall out of sight, or puts them back. */
    hold(names: readonly string[]) {
      const before = picked()
      if (!before && names.length === 0) return
      measure()
      const lead = blocks.find(({ name }) => name === names[0])?.body
      const from = { x: lead?.x ?? 0, y: lead?.y ?? 0 }
      const top = -root.clientHeight / unit
      for (const block of blocks) {
        const { body, seat, thrown, name } = block
        block.seat = names.includes(name) ? seatOf(name) : undefined
        if (block.seat) {
          // What is out of sight comes in from above.
          if (!seat && !thrown && (body.away || before)) {
            const { x, size } = block.seat
            Object.assign(body, nobody(), { x, y: top - size })
            block.size = size
          }
          block.thrown = false
          body.away = true
        } else if (seat && names.length === 0) block.thrown = true
        else if (seat)
          Object.assign(body, { vx: 0, vy: 0, spin: 1.5, away: false })
        else if (!before && !body.away) {
          // The others jump aside before the floor gives way.
          const [dx, dy] = [body.x - from.x, body.y - from.y]
          const far = Math.hypot(dx, dy) + 1
          body.vx += (dx / far) * 7
          body.vy += (dy / far) * 4 - 5
          body.spin += dx / far
        }
      }
      world.open = true
      world.wake()
      pace = 1
      begun = true
      root.removeAttribute('data-waiting')
      if (!motion()) settle()
      invalidate()
    },

    dispose() {
      events.abort()
      sizes.disconnect()
      views.disconnect()
      stop()
      cancelAnimationFrame(request)
    }
  }
}

export type Pile = ReturnType<typeof mountPile>
