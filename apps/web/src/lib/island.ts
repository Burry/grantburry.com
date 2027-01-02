/**
 * Brings one part of the page to life. Whatever it starts has to end with
 * `signal`, which lets `islands/index.ts` stop everything at once.
 */
export type Island = (element: HTMLElement, signal: AbortSignal) => void

/** An element that the markup promised. Without it, the script is of no use. */
export function need<T extends Element = HTMLElement>(
  within: ParentNode,
  selector: string
): T {
  const element = within.querySelector<T>(selector)
  if (!element) throw new Error(`Nothing matches ${selector}`)
  return element
}

export const all = <T extends Element = HTMLElement>(
  within: ParentNode,
  selector: string
) => Array.from(within.querySelectorAll<T>(selector))

export const onEnd = (signal: AbortSignal, end: () => void) =>
  signal.addEventListener('abort', end, { once: true })

/** Observes until `signal`, which observers don't listen to themselves. */
export function observe(
  observer: IntersectionObserver | ResizeObserver,
  elements: Iterable<Element>,
  signal: AbortSignal
) {
  for (const element of elements) observer.observe(element)
  onEnd(signal, () => observer.disconnect())
}

/** Starts something once, when an element is less than a screen away. */
export function whenNear(
  element: Element,
  start: () => void,
  signal: AbortSignal
) {
  const near = new IntersectionObserver(
    (entries) => {
      if (!entries.at(-1)?.isIntersecting) return
      near.disconnect()
      start()
    },
    { rootMargin: '100% 0px' }
  )
  observe(near, [element], signal)
}
