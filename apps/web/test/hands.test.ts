import { afterEach, beforeEach, expect, mock, test } from 'bun:test'

import { trackHands } from '@/globe/hands'

const reactions = {
  hover: mock(),
  touch: mock(),
  turn: mock(),
  zoom: mock(),
  press: mock()
}
let stage: HTMLElement
let life: AbortController

const point = (type: string, pointerId: number, x: number, y: number) =>
  stage.dispatchEvent(
    new PointerEvent(type, {
      pointerId,
      pointerType: 'touch',
      buttons: type === 'pointerup' ? 0 : 1,
      clientX: x,
      clientY: y
    })
  )

beforeEach(() => {
  for (const reaction of Object.values(reactions)) reaction.mockClear()
  stage = document.createElement('div')
  life = new AbortController()
  trackHands(stage, reactions, life.signal)
})
afterEach(() => life.abort())

test('a finger that stays in place presses', () => {
  point('pointerdown', 1, 50, 50)
  point('pointermove', 1, 52, 51)
  point('pointerup', 1, 52, 51)
  expect(reactions.press).toHaveBeenCalledWith({ x: 52, y: 51 })
  expect(reactions.turn).not.toHaveBeenCalled()
})

test('a finger that moves turns the earth, and doesn’t press', () => {
  point('pointerdown', 1, 50, 50)
  point('pointermove', 1, 70, 40)
  expect(reactions.turn).toHaveBeenLastCalledWith(20, -10)
  point('pointerup', 1, 70, 40)
  expect(reactions.press).not.toHaveBeenCalled()
  expect(reactions.zoom).not.toHaveBeenCalled()
  expect(reactions.touch).toHaveBeenLastCalledWith({ held: false })
})

test('two fingers come closer, around their middle', () => {
  point('pointerdown', 1, 100, 100)
  point('pointerdown', 2, 200, 100)
  point('pointermove', 2, 300, 100)
  expect(reactions.zoom).toHaveBeenLastCalledWith(
    expect.objectContaining({ x: 200, y: 100 }),
    2
  )
  expect(reactions.turn).toHaveBeenLastCalledWith(50, 0)

  // The one that stays goes on turning it, from where it is.
  reactions.zoom.mockClear()
  point('pointerup', 1, 100, 100)
  point('pointermove', 2, 310, 100)
  expect(reactions.turn).toHaveBeenLastCalledWith(10, 0)
  expect(reactions.zoom).not.toHaveBeenCalled()
  point('pointerup', 2, 310, 100)
  expect(reactions.press).not.toHaveBeenCalled()
})

test('a trackpad comes closer too, and a wheel still scrolls the page', () => {
  const wheel = (ctrlKey: boolean) => {
    const event = new WheelEvent('wheel', { deltaY: -100, cancelable: true })
    // happy-dom leaves these out of a wheel event.
    for (const [key, value] of Object.entries({
      ctrlKey,
      clientX: 9,
      clientY: 9
    }))
      Object.defineProperty(event, key, { value })
    stage.dispatchEvent(event)
    return event.defaultPrevented
  }
  expect(wheel(false)).toBe(false)
  expect(reactions.zoom).not.toHaveBeenCalled()
  expect(wheel(true)).toBe(true)
  expect(reactions.zoom).toHaveBeenLastCalledWith({ x: 9, y: 9 }, Math.E)
})
