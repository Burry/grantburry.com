/**
 * Brings one part of the page to life. Whatever it starts has to end with
 * `signal`, which lets `islands/index.ts` stop everything at once.
 */
export type Island = (element: HTMLElement, signal: AbortSignal) => void

/** An element that the markup promised. Without it, the script is of no use. */
export function need(within: ParentNode, selector: string): HTMLElement
export function need<T extends Element>(
  within: ParentNode,
  selector: string,
  kind: new () => T
): T
export function need(
  within: ParentNode,
  selector: string,
  kind: new () => Element = HTMLElement
) {
  const element = within.querySelector(selector)
  if (element instanceof kind) return element
  throw new Error(`Nothing matches ${selector}`)
}

export const all = (within: ParentNode, selector: string) => [
  ...within.querySelectorAll<HTMLElement>(selector)
]

/** What an event happened in, out of the elements that match. */
export const hit = ({ target }: Event, selector: string) =>
  target instanceof Element ? target.closest<HTMLElement>(selector) : undefined

export function onEnd(signal: AbortSignal, end: () => void) {
  if (signal.aborted) end()
  else signal.addEventListener('abort', end, { once: true })
}

/** Observes until `signal`, which observers don't listen to themselves. */
export function observe(
  observer: IntersectionObserver | ResizeObserver,
  elements: Iterable<Element>,
  signal: AbortSignal
) {
  for (const element of elements) observer.observe(element)
  onEnd(signal, () => observer.disconnect())
}

/** Tells when an element comes into view, and when it leaves. */
export function watch(
  element: Element,
  react: (seen: boolean) => void,
  signal: AbortSignal,
  rootMargin = '0px'
) {
  const observer = new IntersectionObserver(
    (entries) => react(entries.at(-1)?.isIntersecting ?? false),
    { rootMargin }
  )
  observe(observer, [element], signal)
}

/** Starts something once, when an element is less than a screen away. */
export function whenNear(
  element: Element,
  start: () => void,
  signal: AbortSignal
) {
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some(({ isIntersecting }) => isIntersecting)) return
      observer.disconnect()
      start()
    },
    { rootMargin: '100% 0px' }
  )
  observe(observer, [element], signal)
}
