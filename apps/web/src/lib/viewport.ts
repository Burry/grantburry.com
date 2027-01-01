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

  const measure = () => {
    const page = { width: root.clientWidth, height: corridor.offsetHeight }
    const { x, y } = reachOf(page, screen)
    root.dataset.reach = ''
    root.toggleAttribute('data-rail', x > 0)
    root.toggleAttribute(
      'data-zoomed',
      (window.visualViewport?.scale ?? 1) > 1.1
    )
    root.style.setProperty('--reach-x', `${x}px`)
    root.style.setProperty('--reach-y', `${y}px`)
    // Safari measures its scroll timeline the same way.
    const range = Math.max(0, root.scrollHeight - innerHeight)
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
