import { describe, expect, test } from 'bun:test'

import { STACK, toolsOf } from '@/content/stack'
import { type Body, cornersOf } from '@/pile/body'
import { dropOf, placesOf, worldOf } from '@/pile/drop'
import type { World } from '@/pile/world'

const COUNT = STACK.flatMap(toolsOf).length

function restOf(width: number) {
  const world = worldOf(COUNT, width)
  world.settle()
  return world
}

const average = (values: readonly number[]) =>
  values.reduce((sum, value) => sum + value, 0) / values.length

test('a tidy pile has a place for each block', () => {
  const places = placesOf(COUNT).map(({ column, level }) => [column, level])
  expect(new Set(places.map(String)).size).toBe(COUNT)
})

/**
 * How high the pile is when it is this many blocks wide. The size of a block in
 * `stack.css` says how much height goes with a width.
 */
function heightFor(width: number) {
  const narrow = (1 - 0.0494 * width) / 0.072
  const wide = (1 - 0.0295 * width) / 0.112
  return Math.max(narrow, wide)
}

// From the narrowest phones up to the widest screens.
describe.each([7.5, 8, 9.25, 10.75, 12, 13.5, 15, 17])(
  '%d blocks wide',
  (width) => {
    const { bodies, resting } = restOf(width)

    test('everything comes to rest between the walls', () => {
      expect(resting).toBe(true)
      for (const body of bodies) {
        expect(body.away).toBe(false)
        for (const [x, y] of cornersOf(body)) {
          expect(Math.abs(x)).toBeLessThan(width / 2 + 0.1)
          expect(y).toBeLessThan(0.1)
        }
      }
    })

    test('no two blocks are in the same place', () => {
      for (const [index, a] of bodies.entries()) {
        for (const b of bodies.slice(index + 1))
          expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(0.93)
      }
    })

    test('it fills most of the box, and nothing sticks out', () => {
      const height = heightFor(width)
      const tops = bodies.flatMap(cornersOf).map(([, y]) => -y)
      expect(Math.max(...tops)).toBeLessThan(height)
      // Also on both sides, and not just in the middle.
      for (const side of [-1, 0, 1]) {
        const near = bodies.filter(
          ({ x }) => Math.abs(x - side * (width / 3)) < width / 6
        )
        expect(Math.max(...near.map(({ y }) => 0.5 - y))).toBeGreaterThan(
          height * 0.6
        )
      }
    })

    test('the last ones end up on top', () => {
      const high = (from: number, to: number) =>
        average(bodies.slice(from, to).map(({ y }) => -y))
      const third = Math.floor(COUNT / 3)
      expect(high(third, 2 * third)).toBeGreaterThan(high(0, third) + 0.5)
      expect(high(2 * third, COUNT)).toBeGreaterThan(
        high(third, 2 * third) + 0.5
      )
    })
  }
)

test('the same drop always ends in the same pile', () => {
  expect(restOf(16).bodies).toEqual(restOf(16).bodies)
  expect(dropOf(COUNT, 16)).toEqual(dropOf(COUNT, 16))
  expect(dropOf(COUNT, 16, 2)).not.toEqual(dropOf(COUNT, 16))
})

describe('a pile that has come to rest', () => {
  const run = (world: World, seconds: number) => {
    for (let step = 0; step < seconds * 120; step++) world.step()
  }
  const copy = (bodies: readonly Body[]) => bodies.map((body) => ({ ...body }))

  test('falls over when something sweeps through it', () => {
    const world = restOf(16)
    const before = copy(world.bodies)
    for (let x = -6; x < 6; x += 0.4) {
      world.sweep([x, -3], [x + 0.4, -3], [13, 0])
      run(world, 1 / 60)
    }
    expect(world.resting).toBe(false)
    run(world, 6)
    expect(world.resting).toBe(true)
    const moved = world.bodies.filter(
      ({ x }, index) => Math.abs(x - (before[index]?.x ?? 0)) > 0.5
    )
    expect(moved.length).toBeGreaterThan(10)
  })

  const highest = ({ bodies }: World) => {
    const [body] = bodies.toSorted((a, b) => a.y - b.y)
    if (!body) throw new Error('The pile is empty')
    return body
  }

  test('a block follows the hand that holds it, and falls back down', () => {
    const world = restOf(16)
    const body = highest(world)
    world.grab(body, [body.x, body.y])
    for (let step = 1; step <= 60; step++) {
      world.drag([-5, body.y - step / 60])
      run(world, 1 / 60)
    }
    world.drag([-5, -12])
    run(world, 1)
    expect(Math.hypot(body.x + 5, body.y + 12)).toBeLessThan(0.6)
    // It stays there for as long as someone holds it.
    expect(world.resting).toBe(false)
    world.release()
    run(world, 6)
    expect(world.resting).toBe(true)
    expect(body.y).toBeGreaterThan(-6)
  })

  test('a block keeps the speed it is thrown with, up to a limit', () => {
    const world = restOf(28)
    const body = highest(world)
    world.grab(body, [body.x, body.y])
    for (let x = 0; x < 6; x += 0.5) {
      world.drag([x, -14])
      run(world, 1 / 60)
    }
    world.release()
    expect(body.vx).toBeGreaterThan(5)
    expect(Math.hypot(body.vx, body.vy)).toBeLessThan(28.1)
    const from = body.x
    run(world, 0.2)
    expect(body.x).toBeGreaterThan(from + 1)
  })
})
