interface Size {
  width: number
  height: number
}

/** Safari's controls are never thicker than this. More is another window. */
const LARGEST = 200
/** Less than this on the side is a rounding error. */
const SMALLEST_RAIL = 24

/**
 * How far the screen reaches past the page, across and down. Safari on iPhone
 * covers that part with its controls, but shows the page through them.
 *
 * `screen` keeps its portrait size when an iPhone turns, so this tries both
 * ways round and takes the one where the page is a closer fit.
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
 * Whether the corridor can scroll with the page and still stand still on the
 * screen, which is the only way to get it under the controls: Safari cuts off
 * anything fixed. Scroll timelines left the main thread in Safari 26.4, along
 * with the release of grid lanes. Before that, the corridor would trail.
 */
export const canReach = () =>
  CSS.supports('-webkit-touch-callout: none') &&
  CSS.supports('animation-timeline: scroll()') &&
  CSS.supports('display: grid-lanes')

/** Lets the corridor reach under Safari's controls, and keeps up with them. */
export function trackReach(corridor: HTMLElement) {
  if (!canReach()) return
  const root = document.documentElement
  const events = new AbortController()
  const { signal } = events

  // Every change restyles the whole page, and Safari calls for a measurement in
  // every frame while its controls move.
  let measured = ''
  const measure = () => {
    const page = { width: root.clientWidth, height: corridor.offsetHeight }
    const { x, y } = reachOf(page, screen)
    const zoomed = (window.visualViewport?.scale ?? 1) > 1.1
    // Safari measures its scroll timeline the same way.
    const range = Math.max(0, root.scrollHeight - innerHeight)
    if (measured === (measured = String([x, y, zoomed, range]))) return
    root.dataset.reach = ''
    root.toggleAttribute('data-rail', x > 0)
    root.toggleAttribute('data-zoomed', zoomed)
    root.style.setProperty('--reach-x', `${x}px`)
    root.style.setProperty('--reach-y', `${y}px`)
    root.style.setProperty('--scroll-range', `${range}px`)
  }
  measure()

  const observer = new ResizeObserver(measure)
  observer.observe(document.body)
  observer.observe(corridor)
  addEventListener('resize', measure, { signal })
  window.visualViewport?.addEventListener('resize', measure, { signal })
  // Moving the focus can still scroll the page sideways.
  addEventListener(
    'scroll',
    () => {
      if (scrollX <= 0 || !('rail' in root.dataset)) return
      if ('zoomed' in root.dataset) return
      scrollTo({ left: 0, top: scrollY, behavior: 'instant' })
    },
    { signal, passive: true }
  )

  return () => {
    events.abort()
    observer.disconnect()
    for (const name of ['reach', 'rail', 'zoomed']) delete root.dataset[name]
    for (const name of ['--reach-x', '--reach-y', '--scroll-range']) {
      root.style.removeProperty(name)
    }
  }
}

/** A hardware keyboard only brings up a narrow strip, which is not worth a move. */
const SMALLEST_KEYBOARD = 120
/** Safari floats its address bar above the keyboard, and doesn't say so. */
const ADDRESS_BAR = 48

/**
 * Tells a fixed element how much of it the keyboard of a phone covers, as
 * `--keyboard`, and how far the browser pushed it up, as `--pushed`. Both are
 * only there while someone types, because Safari can forget to take back the
 * push. The element itself keeps its size, so nothing behind it ever shows.
 */
export function avoidKeyboard(element: HTMLElement) {
  const view = window.visualViewport
  if (!view) return
  const events = new AbortController()
  const { signal } = events
  const floats = CSS.supports('-webkit-touch-callout: none')
  let measured = ''

  const measure = () => {
    const typing =
      document.activeElement?.tagName === 'TEXTAREA' && view.scale < 1.01
    const covered = element.clientHeight - view.offsetTop - view.height
    const open = typing && covered + view.offsetTop > SMALLEST_KEYBOARD
    const keyboard = open
      ? Math.max(0, covered) + (floats ? ADDRESS_BAR : 0)
      : 0
    const pushed = open ? view.offsetTop : 0
    if (measured === (measured = String([keyboard, pushed]))) return
    element.style.setProperty('--keyboard', `${keyboard}px`)
    element.style.setProperty('--pushed', `${pushed}px`)
  }
  measure()
  view.addEventListener('resize', measure, { signal })
  view.addEventListener('scroll', measure, { signal })
  element.addEventListener('focusin', measure, { signal })
  element.addEventListener('focusout', () => setTimeout(measure), { signal })

  return () => {
    events.abort()
    element.style.removeProperty('--keyboard')
    element.style.removeProperty('--pushed')
  }
}
