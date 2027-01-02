import { createComparison } from './changes'
import { observe, onEnd } from './island'

interface Size {
  width: number
  height: number
}

/** Safari's controls are never thicker. More is another window. */
const LARGEST = 200
/** Less than this on the side is a rounding error. */
const SMALLEST_RAIL = 24
/** The inner screen of an iPhone Duo starts at 585, and has the bar at the top. */
const WIDEST_UPRIGHT = 544

/**
 * How far the screen reaches past the page, across and down. `screen` keeps its
 * portrait size when an iPhone turns, so this takes the closer fit of both ways
 * round.
 */
export function reachOf(page: Size, screen: Size) {
  const gaps = [
    { x: screen.width - page.width, y: screen.height - page.height },
    { x: screen.height - page.width, y: screen.width - page.height }
  ].filter(({ x, y }) => x >= -1 && y >= -1)
  const [fit] = gaps.toSorted((a, b) => Math.min(a.x, a.y) - Math.min(b.x, b.y))
  const within = (gap = 0, smallest = 1) =>
    gap >= smallest && gap <= LARGEST ? Math.round(gap) : 0
  return { x: within(fit?.x, SMALLEST_RAIL), y: within(fit?.y) }
}

/**
 * Whether Safari's address bar is at the bottom: on every iPhone that stands
 * upright, and on the outer screen of an iPhone Duo also on its side. That one
 * has controls down the side. Everywhere else, the bar is at the top.
 */
export const barBelow = (page: Size, rail: boolean) =>
  rail || (page.width < WIDEST_UPRIGHT && page.width < page.height)

/** Only Safari on iOS and iPadOS knows this one. */
const onPhone = () => CSS.supports('-webkit-touch-callout: none')

/** Rounding errors are smaller than this. */
const zoomedIn = (view: VisualViewport | null) => (view?.scale ?? 1) > 1.01

/** Lets the corridor reach under Safari's controls, and keeps up with them. */
export function trackReach(corridor: HTMLElement, signal: AbortSignal) {
  if (!onPhone()) return
  const root = document.documentElement
  // Safari calls for a measurement in every frame while its controls move. On
  // the root, each of them would restyle the whole page.
  const { style } = corridor.parentElement ?? corridor
  const changed = createComparison()

  const measure = () => {
    const page = { width: root.clientWidth, height: corridor.offsetHeight }
    const { x, y } = reachOf(page, screen)
    const below = barBelow(page, x > 0)
    if (!changed([x, y, below])) return
    root.toggleAttribute('data-reach', true)
    root.toggleAttribute('data-rail', x > 0)
    root.toggleAttribute('data-bar-below', below)
    style.setProperty('--reach-x', `${x}px`)
    style.setProperty('--reach-y', `${y}px`)
  }
  measure()

  observe(new ResizeObserver(measure), [root, corridor], signal)
  window.addEventListener('resize', measure, { signal })
  // Moving the focus can still scroll the page sideways. Correcting that before
  // Safari is done would fight with the finger.
  window.addEventListener(
    'scrollend',
    () => {
      if (scrollX <= 0 || !('rail' in root.dataset)) return
      if (zoomedIn(window.visualViewport)) return
      scrollTo({ left: 0, top: scrollY, behavior: 'instant' })
    },
    { signal, passive: true }
  )

  onEnd(signal, () => {
    delete root.dataset.reach
    delete root.dataset.rail
    delete root.dataset.barBelow
    for (const name of ['--reach-x', '--reach-y']) style.removeProperty(name)
  })
}

/**
 * Keeps the page at 100% on iOS, where Safari ignores a viewport that forbids
 * zooming, and remembers any zoom for the next visit.
 *
 * A page at its smallest zoom stays there when that changes, since Safari 26.4.
 * So this calls the current zoom the smallest, and then takes it back to 1.
 */
export function holdZoom(root: HTMLElement, signal: AbortSignal) {
  const view = window.visualViewport
  const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]')
  if (!view || !meta || !onPhone()) return
  const { content } = meta
  let pinching = false

  const reset = () => {
    const zoomed = zoomedIn(view)
    // Should a later Safari ignore all this, people can still zoom out.
    root.toggleAttribute('data-zoomed', zoomed)
    if (!zoomed || pinching) return
    const smallest = Math.ceil(view.scale * 1000) / 1000
    meta.content = content.replace(
      /minimum-scale=[\d.]+/u,
      `minimum-scale=${smallest}`
    )
    meta.content = content
  }
  const pinch = (event: Event) => {
    pinching = zoomedIn(view)
    if (!pinching) event.preventDefault()
  }
  const release = () => {
    pinching = false
    reset()
  }

  reset()
  view.addEventListener('resize', reset, { signal })
  window.addEventListener('pageshow', reset, { signal })
  document.addEventListener('visibilitychange', reset, { signal })
  document.addEventListener('gesturestart', pinch, { signal })
  document.addEventListener('gesturechange', pinch, { signal })
  document.addEventListener('gestureend', release, { signal })
  onEnd(signal, () => delete root.dataset.zoomed)
}

/** A hardware keyboard only brings up a narrow strip. */
const SMALLEST_KEYBOARD = 120
/** Safari floats its address bar above the keyboard, and doesn't say so. */
const ADDRESS_BAR = 48

/**
 * Tells a fixed element how much of it the keyboard of a phone covers, as
 * `--keyboard`, and how far the browser pushed it up, as `--pushed`. Both only
 * count while someone types, because Safari can forget to take back the push.
 */
export function avoidKeyboard(element: HTMLElement, signal: AbortSignal) {
  const view = window.visualViewport
  if (!view) return
  const floats = onPhone()
  const changed = createComparison()
  let leaving: ReturnType<typeof setTimeout> | undefined

  const measure = () => {
    const typing =
      document.activeElement?.tagName === 'TEXTAREA' && view.scale < 1.01
    const covered = element.clientHeight - view.offsetTop - view.height
    const open = typing && covered + view.offsetTop > SMALLEST_KEYBOARD
    const keyboard = open
      ? Math.max(0, covered) + (floats ? ADDRESS_BAR : 0)
      : 0
    const pushed = open ? view.offsetTop : 0
    if (!changed([keyboard, pushed])) return
    element.style.setProperty('--keyboard', `${keyboard}px`)
    element.style.setProperty('--pushed', `${pushed}px`)
  }
  measure()
  view.addEventListener('resize', measure, { signal })
  view.addEventListener('scroll', measure, { signal })
  element.addEventListener('focusin', measure, { signal })
  // The next field only has the focus after this event.
  const leave = () => {
    leaving = setTimeout(measure, 0)
  }
  element.addEventListener('focusout', leave, { signal })

  onEnd(signal, () => {
    clearTimeout(leaving)
    element.style.removeProperty('--keyboard')
    element.style.removeProperty('--pushed')
  })
}
