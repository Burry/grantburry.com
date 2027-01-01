import { describe, expect, test } from 'bun:test'

import { expand, type LetterPose } from '@/wordmark/expand'
import { createFollower } from '@/wordmark/follow'
import { LETTERS, LINE_WIDTH, WORD_WIDTH } from '@/wordmark/letters'
import { foldedAt, placeWordmark } from '@/wordmark/place'

const STEPS = Array.from({ length: 101 }, (_, i) => i / 100)

const drawn = (poses: readonly LetterPose[]) =>
  poses
    .filter((pose) => pose.blocks.length > 0)
    .map((pose) => pose.letter.char)
    .join('')

const area = ({ blocks }: LetterPose) =>
  blocks.reduce((sum, { w, h }) => sum + w * h, 0)

const right = (pose: LetterPose) =>
  pose.x + Math.max(...pose.blocks.map((b) => b.x + b.w))

describe('letters', () => {
  test('spell grant burry and fill the width they claim', () => {
    expect(LETTERS.map((letter) => letter.char).join('')).toBe('grantburry')
    for (const word of [0, 1] as const) {
      const last = LETTERS.findLast((letter) => letter.word === word)
      expect((last?.x ?? 0) + (last?.width ?? 0)).toBe(WORD_WIDTH)
    }
  })
})

describe.each([
  ['on one line', false],
  ['stacked', true]
])('expanding %s', (_, stacked) => {
  test('starts as the gb logo', () => {
    const poses = expand(0, stacked)
    expect(drawn(poses)).toBe('gb')
    const b = poses.find((pose) => pose.letter.char === 'b')
    expect(b).toMatchObject({ x: 90, y: 0 })
  })

  test('ends with every letter whole and in place', () => {
    const poses = expand(1, stacked)
    expect(drawn(poses)).toBe('grantburry')
    for (const pose of poses) {
      const bars = pose.letter.bars.map(({ x, y, w, h }) => ({ x, y, w, h }))
      expect(pose.blocks).toEqual(bars)
    }
    const width = Math.max(...poses.map(right))
    expect(width).toBe(stacked ? WORD_WIDTH : LINE_WIDTH)
  })

  test('never shrinks a letter on the way', () => {
    let before = expand(0, stacked)
    for (const step of STEPS) {
      const now = expand(step, stacked)
      for (const [i, pose] of now.entries()) {
        const previous = before[i]
        if (previous) expect(area(pose)).toBeGreaterThanOrEqual(area(previous))
      }
      before = now
    }
  })
})

test('letters stay clear of the b as it slides past', () => {
  for (const step of STEPS) {
    const poses = expand(step, false)
    const b = poses.find((pose) => pose.letter.char === 'b')
    for (const pose of poses.slice(1, 5)) {
      if (pose.blocks.length > 0) {
        expect(right(pose)).toBeLessThanOrEqual(b?.x ?? 0)
      }
    }
  }
})

describe('placing', () => {
  const input = {
    home: { x: 40, y: 40, width: 1360 },
    dock: { x: 40, width: 102 },
    stacked: false,
    folded: 0,
    grown: 1
  }

  test('spans its home before any scrolling', () => {
    const { x, y, scale, progress } = placeWordmark(input)
    expect({ x, y, progress }).toEqual({ x: 40, y: 40, progress: 1 })
    expect(scale * LINE_WIDTH).toBe(1360)
  })

  test('docks as the logo after scrolling', () => {
    const { x, y, scale, progress } = placeWordmark({
      ...input,
      folded: foldedAt(900, 900)
    })
    expect({ x, y, progress }).toEqual({ x: 40, y: 40, progress: 0 })
    expect(scale * 170).toBeCloseTo(102)
  })

  test('keeps its size when there is no dock', () => {
    const folded = { ...input, dock: undefined, folded: 1 }
    const { x, y, scale, progress } = placeWordmark(folded)
    expect({ x, y, progress }).toEqual({ x: 40, y: 40, progress: 0 })
    expect(scale * LINE_WIDTH).toBe(1360)
  })
})

describe('following the scroll position', () => {
  const FRAME = 1 / 60

  /** Plays the targets one per frame, then waits, and returns what it showed. */
  function play(targets: readonly number[], rest: number) {
    const follower = createFollower()
    follower.jump(targets[0] ?? 0)
    const last = targets.at(-1) ?? 0
    const all = [...targets, ...Array.from({ length: rest }, () => last)]
    return all.map((target) => follower.step(target, FRAME))
  }

  test('a flick still plays the whole fold, in small steps', () => {
    const shown = play([0, 0.3, 0.3, 0.8, 1], 40)
    const steps = shown.map((value, index) => value - (shown[index - 1] ?? 0))
    expect(Math.max(...steps)).toBeLessThan(0.1)
    expect(Math.min(...steps)).toBeGreaterThanOrEqual(0)
    expect(shown.at(-1)).toBe(1)
  })

  test('uneven reports of an even scroll come out even', () => {
    const uneven = Array.from({ length: 60 }, (_, i) => Math.floor(i / 3) / 20)
    const shown = play(uneven, 0).slice(20)
    const steps = shown
      .map((value, index) => value - (shown[index - 1] ?? value))
      .slice(1)
    expect(Math.max(...steps) / Math.min(...steps)).toBeLessThan(1.7)
  })

  test('starts where the page is, without playing anything', () => {
    expect(createFollower().step(0.7, FRAME)).toBe(0.7)
  })
})
