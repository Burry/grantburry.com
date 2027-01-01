import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test'

import { avoidKeyboard, reachOf, trackReach } from '@/lib/viewport'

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
    const corridor = phone(size(382, 618))
    const stop = trackReach(corridor)
    expect(root.dataset).toHaveProperty('reach')
    expect(root.dataset).toHaveProperty('rail')
    expect(corridor.style.getPropertyValue('--reach-x')).toBe('84px')
    expect(corridor.style.getPropertyValue('--reach-y')).toBe('60px')
    stop?.()
    expect(root.dataset).not.toHaveProperty('reach')
    expect(root.dataset).not.toHaveProperty('rail')
    expect(corridor.style.getPropertyValue('--reach-x')).toBe('')
  })

  test('leaves every other browser alone', () => {
    expect(trackReach(document.createElement('div'))).toBeUndefined()
    expect(root.dataset).not.toHaveProperty('reach')
  })
})

describe('the keyboard', () => {
  const real = Object.getOwnPropertyDescriptor(globalThis, 'visualViewport')
  const element = document.createElement('div')
  const field = document.createElement('textarea')
  const view = Object.assign(new EventTarget(), {
    scale: 1,
    offsetTop: 0,
    height: 660
  })
  let stop: (() => void) | undefined

  function move(height: number, offsetTop = 0) {
    Object.assign(view, { height, offsetTop })
    view.dispatchEvent(new Event('resize'))
    return ['--keyboard', '--pushed'].map((name) =>
      element.style.getPropertyValue(name)
    )
  }

  beforeEach(() => {
    Object.defineProperty(globalThis, 'visualViewport', {
      value: view,
      configurable: true
    })
    Object.defineProperty(element, 'clientHeight', {
      value: 660,
      configurable: true
    })
    view.scale = 1
    move(660)
    element.append(field)
    document.body.append(element)
    stop = avoidKeyboard(element)
  })

  afterEach(() => {
    stop?.()
    element.remove()
    if (real) Object.defineProperty(globalThis, 'visualViewport', real)
    else Reflect.deleteProperty(globalThis, 'visualViewport')
  })

  test('makes room for it, and for a page that Safari moved', () => {
    field.focus()
    expect(move(324)).toEqual(['336px', '0px'])
    expect(move(324, 60)).toEqual(['276px', '60px'])
  })

  test('forgets the offset that Safari leaves behind', () => {
    field.focus()
    move(324)
    field.blur()
    expect(move(660, 24)).toEqual(['0px', '0px'])
  })

  test('ignores an address bar that comes and goes, and zooming in', () => {
    field.focus()
    expect(move(600)).toEqual(['0px', '0px'])
    view.scale = 2
    expect(move(330)).toEqual(['0px', '0px'])
  })
})
