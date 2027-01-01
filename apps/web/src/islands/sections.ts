import { all, type Island, need, observe } from '@/lib/island'

/** How far down the screen a section has to start to be the current one. */
const LINE = 0.4

/** Shows which section someone is reading, or the one they came past. */
export const sections: Island = (bar, signal) => {
  const list = need(bar, '#sections')
  const label = need(bar, '[data-current]')
  const links = all<HTMLAnchorElement>(bar, 'nav a')
  list.addEventListener('click', () => list.hidePopover(), { signal })

  const places = all(document, 'main > section').filter(({ id }) =>
    links.some(({ hash }) => hash === `#${id}`)
  )
  if (places.length === 0) return

  const find = () => {
    const line = document.documentElement.clientHeight * LINE
    const here = places.findLast(
      (place) => place.getBoundingClientRect().top <= line
    )
    const hash = `#${here?.id ?? 'top'}`
    for (const link of links)
      if (link.hash === hash) {
        link.setAttribute('aria-current', 'location')
        if (list.contains(link)) label.textContent = link.textContent
      } else link.removeAttribute('aria-current')
  }
  // It calls when the start of a section crosses the line, either way.
  observe(
    new IntersectionObserver(find, {
      rootMargin: `0px 0px -${(1 - LINE) * 100}% 0px`
    }),
    places,
    signal
  )
}
