import { describe, expect, test } from 'bun:test'

import { expand, type LetterPose } from '@/wordmark/expand'
import { LETTERS, LINE_WIDTH, WORD_WIDTH } from '@/wordmark/letters'
import { placeWordmark } from '@/wordmark/place'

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
    dock: { x: 40, y: 32, width: 102 },
    stacked: false,
    scroll: 0,
    viewportHeight: 900,
    grown: 1
  }

  test('spans its home before any scrolling', () => {
    const { x, y, scale, progress } = placeWordmark(input)
    expect({ x, y, progress }).toEqual({ x: 40, y: 40, progress: 1 })
    expect(scale * LINE_WIDTH).toBe(1360)
  })

  test('docks as the logo after scrolling', () => {
    const { x, y, scale, progress } = placeWordmark({ ...input, scroll: 900 })
    expect({ x, y, progress }).toEqual({ x: 40, y: 32, progress: 0 })
    expect(scale * 170).toBeCloseTo(102)
  })

  test('leaves with the page when there is no dock', () => {
    const { y } = placeWordmark({ ...input, dock: undefined, scroll: 300 })
    expect(y).toBe(-260)
  })
})
