import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test'

import {
  avoidKeyboard,
  barBelow,
  holdZoom,
  reachOf,
  trackReach
} from '@/lib/viewport'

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

describe('which side Safari’s address bar is on', () => {
  test.each([
    ['closed, upright', size(382, 618), true, true],
    ['closed, on its side', size(594, 406), true, true],
    ['open, upright', size(669, 902), false, false],
    ['open, upright, with tabs down the side', size(585, 902), false, false],
    ['open, on its side', size(951, 620), false, false],
    ['open, next to another window', size(385, 609), false, true],
    ['another iPhone, upright', size(440, 894), false, true],
    ['another iPhone, on its side', size(750, 402), false, false],
    ['iPad', size(820, 1106), false, false]
  ])('%s', (_, page, rail, below) => {
    expect(barBelow(page, rail)).toBe(below)
  })
})

describe('tracking', () => {
  const root = document.documentElement
  const life = new AbortController()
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
    trackReach(corridor, life.signal)
    expect(root.dataset).toHaveProperty('reach')
    expect(root.dataset).toHaveProperty('rail')
    expect(root.dataset).toHaveProperty('barBelow')
    expect(corridor.style.getPropertyValue('--reach-x')).toBe('84px')
    expect(corridor.style.getPropertyValue('--reach-y')).toBe('60px')
    life.abort()
    expect(root.dataset).not.toHaveProperty('reach')
    expect(root.dataset).not.toHaveProperty('rail')
    expect(root.dataset).not.toHaveProperty('barBelow')
    expect(corridor.style.getPropertyValue('--reach-x')).toBe('')
  })

  test('leaves every other browser alone', () => {
    trackReach(document.createElement('div'), AbortSignal.timeout(0))
    expect(root.dataset).not.toHaveProperty('reach')
  })
})

describe('holding the zoom at 100%', () => {
  const real = Object.getOwnPropertyDescriptor(globalThis, 'visualViewport')
  const root = document.documentElement
  const natural =
    'width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover'
  let undo: (() => void)[] = []

  /**
   * Safari, as far as zooming goes: `viewportConfigurationChanged` from
   * WebPageIOS.mm, with the limit of 5 that it uses for pages that forbid
   * zooming. Versions before 26.4 don't follow the smallest zoom down.
   */
  function safari(scale: number, { follows = true } = {}) {
    const view = Object.assign(new EventTarget(), { scale })
    Object.defineProperty(globalThis, 'visualViewport', {
      value: view,
      configurable: true
    })
    const supports = spyOn(
      Object.getPrototypeOf(CSS) as typeof CSS,
      'supports'
    ).mockReturnValue(true)
    const meta = document.createElement('meta')
    meta.name = 'viewport'
    let content = natural
    let before = 1
    Object.defineProperty(meta, 'content', {
      get: () => content,
      set(value: string) {
        content = value
        const smallest = Number(/minimum-scale=([\d.]+)/u.exec(value)?.[1])
        const atSmallest = Math.abs(view.scale - before) < 0.001
        view.scale =
          follows && atSmallest
            ? smallest
            : Math.max(Math.min(view.scale, 5), smallest)
        before = smallest
      }
    })
    document.head.append(meta)
    const life = new AbortController()
    holdZoom(root, life.signal)
    undo = [
      () => life.abort(),
      () => meta.remove(),
      () => supports.mockRestore()
    ]
    const zoomTo = (next: number) => {
      view.scale = next
      view.dispatchEvent(new Event('resize'))
    }
    const pinch = () => {
      const event = new Event('gesturestart', { cancelable: true })
      document.dispatchEvent(event)
      return !event.defaultPrevented
    }
    return { view, meta, zoomTo, pinch }
  }

  afterEach(() => {
    for (const step of undo) step()
    undo = []
    if (real) Object.defineProperty(globalThis, 'visualViewport', real)
    else Reflect.deleteProperty(globalThis, 'visualViewport')
  })

  test('undoes the zoom that Safari remembers', () => {
    const { view, meta } = safari(1.4294117)
    expect(view.scale).toBe(1)
    expect(meta.content).toBe(natural)
  })

  test('undoes the zoom that comes from folding the phone', () => {
    const { view, zoomTo, pinch } = safari(1)
    for (const scale of [1.0926, 1.22, 4.9]) {
      zoomTo(scale)
      expect(view.scale).toBe(1)
    }
    zoomTo(1)
    expect(root.dataset).not.toHaveProperty('zoomed')
    expect(pinch()).toBe(false)
  })

  test('lets people zoom out when Safari can’t', () => {
    const { pinch, zoomTo } = safari(1.43, { follows: false })
    expect(root.dataset).toHaveProperty('zoomed')
    expect(pinch()).toBe(true)
    zoomTo(1)
    expect(root.dataset).not.toHaveProperty('zoomed')
    expect(pinch()).toBe(false)
  })

  test('starts from a viewport that it knows how to change', async () => {
    const page = await Bun.file(`${import.meta.dir}/../index.html`).text()
    expect(page).toContain(natural)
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
  let life = new AbortController()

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
    life = new AbortController()
    avoidKeyboard(element, life.signal)
  })

  afterEach(() => {
    life.abort()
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

  test('leaves nothing behind when it stops right after typing', async () => {
    field.focus()
    move(324)
    field.blur()
    life.abort()
    await Bun.sleep(1)
    expect(move(324)).toEqual(['', ''])
  })
})
