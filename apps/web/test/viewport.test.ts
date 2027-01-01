import { afterEach, describe, expect, spyOn, test } from 'bun:test'

import { reachOf, trackReach } from '@/lib/viewport'

const size = (width: number, height: number) => ({ width, height })

// Viewports from “WebKit Features for Safari 27.1”. Screens keep their
// portrait size when the phone turns.
const OUTER = size(466, 678)
const INNER = size(669, 951)

describe('how far the corridor reaches under Safari’s controls', () => {
  test.each([
    ['closed, upright', size(382, 618), OUTER, { x: 84, y: 60 }],
    ['closed, on its side', size(594, 406), OUTER, { x: 84, y: 60 }],
    ['open, upright', size(669, 902), INNER, { x: 0, y: 49 }],
    ['open, on its side', size(951, 620), INNER, { x: 0, y: 49 }],
    ['open, next to another window', size(385, 609), INNER, { x: 0, y: 60 }],
    [
      'another iPhone, upright',
      size(402, 796),
      size(402, 874),
      { x: 0, y: 78 }
    ],
    ['full screen', size(402, 874), size(402, 874), { x: 0, y: 0 }]
  ])('%s', (_, page, screen, reach) => {
    expect(reachOf(page, screen)).toEqual(reach)
  })

  test('works the same when the screen does turn with the phone', () => {
    const turned = size(678, 466)
    expect(reachOf(size(594, 406), turned)).toEqual({ x: 84, y: 60 })
  })
})

describe('tracking', () => {
  const root = document.documentElement
  let restore: (() => void)[] = []

  function phone(page: { width: number; height: number }) {
    const supports = spyOn(
      Object.getPrototypeOf(CSS) as typeof CSS,
      'supports'
    ).mockReturnValue(true)
    const width = spyOn(root, 'clientWidth', 'get').mockReturnValue(page.width)
    const device = [
      spyOn(screen, 'width', 'get').mockReturnValue(OUTER.width),
      spyOn(screen, 'height', 'get').mockReturnValue(OUTER.height)
    ]
    restore = [supports, width, ...device].map((spy) => () => spy.mockRestore())
    const corridor = document.createElement('div')
    Object.defineProperty(corridor, 'offsetHeight', { value: page.height })
    return corridor
  }

  afterEach(() => {
    for (const undo of restore) undo()
    restore = []
  })

  test('says how far to reach, and cleans up', () => {
    const stop = trackReach(phone(size(382, 618)))
    expect(root.dataset).toHaveProperty('reach')
    expect(root.dataset).toHaveProperty('rail')
    expect(root.style.getPropertyValue('--reach-x')).toBe('84px')
    expect(root.style.getPropertyValue('--reach-y')).toBe('60px')
    stop?.()
    expect(root.dataset).not.toHaveProperty('reach')
    expect(root.dataset).not.toHaveProperty('rail')
    expect(root.style.getPropertyValue('--reach-x')).toBe('')
  })

  test('leaves every other browser alone', () => {
    expect(trackReach(document.createElement('div'))).toBeUndefined()
    expect(root.dataset).not.toHaveProperty('reach')
  })
})
