import { hit } from '@/lib/island'

import type { Body, Vector } from './body'
import type { World } from './world'

interface Pile {
  /** What the physics know as this block. */
  bodyOf: (element: Element) => Body | undefined
  /** Where an event happened, in blocks. */
  place: (event: PointerEvent) => Vector
  /** Nothing can be moved while a tool shows what it is for. */
  isFree: () => boolean
  onMove: () => void
}

/** A press that moves further than this, in pixels, is no click. */
const SLOP = 6
/** A pointer slower than this, in blocks a second, only wants to click. */
const CAREFUL = 8
const GRIP = 0.45
const FASTEST = 13

/**
 * Lets people drag a block and throw it, or push the pile with a fast pointer.
 * A press without any of that stays a click.
 */
export function followHand(
  root: HTMLElement,
  world: World,
  { bodyOf, place, isFree, onMove }: Pile,
  signal: AbortSignal
) {
  let press: { event: PointerEvent; block: HTMLElement } | undefined
  let held: HTMLElement | undefined
  let dragged = false
  /** Since it threw something, the pointer hasn't slowed down yet. */
  let thrown = false
  let last = { at: [0, 0] as Vector, time: 0 }

  function down(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0) return
    dragged = false
    const block = hit(event, '[data-block]')
    press = block && isFree() ? { event, block } : undefined
  }

  /** Takes the block once it is clear that this is no click. */
  function take(event: PointerEvent) {
    if (!press || held) return
    const { clientX, clientY } = press.event
    const way = [event.clientX - clientX, event.clientY - clientY] as const
    const body = bodyOf(press.block)
    if (!body || Math.hypot(...way) < SLOP) return
    held = press.block
    dragged = true
    held.setPointerCapture(event.pointerId)
    held.toggleAttribute('data-held', true)
    world.grab(body, place(press.event))
  }

  function sweep(event: PointerEvent) {
    const at = place(event)
    const from = last
    last = { at, time: event.timeStamp }
    const dt = (last.time - from.time) / 1000
    if (!isFree() || dt <= 0 || dt > 0.1) return
    const way = [at[0] - from.at[0], at[1] - from.at[1]] as const
    const speed = Math.hypot(...way) / dt
    thrown &&= speed > CAREFUL
    if (thrown || speed < CAREFUL) return
    const part = Math.min(speed * GRIP, FASTEST) / speed / dt
    world.sweep(from.at, at, [way[0] * part, way[1] * part])
    onMove()
  }

  function move(event: PointerEvent) {
    // It was let go outside, before it moved enough to be captured.
    if (event.buttons === 0) release()
    take(event)
    if (held) {
      world.drag(place(event))
      onMove()
    } else if (!press) {
      sweep(event)
    }
  }

  function release() {
    press = undefined
    if (!held) return
    held.toggleAttribute('data-held', false)
    held = undefined
    thrown = true
    world.release()
    onMove()
  }

  root.addEventListener('pointerdown', down, { signal })
  root.addEventListener('pointermove', move, { signal, passive: true })
  root.addEventListener('pointerup', release, { signal })
  root.addEventListener('pointercancel', release, { signal })
  root.addEventListener(
    'click',
    (event) => {
      // Letting go counts as a click as well. One from a key has no detail.
      if (dragged && event.detail > 0) event.stopImmediatePropagation()
    },
    { capture: true, signal }
  )
}
