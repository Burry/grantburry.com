type Listener = (visible: boolean) => void

const listeners = new Map<Element, Listener>()
let observer: IntersectionObserver | undefined

/**
 * Says when an element comes into view and when it leaves, a little inside the
 * edges of the screen. Everything shares one observer.
 */
export function watchSight(element: Element, listener: Listener) {
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        listeners.get(target)?.(isIntersecting)
      }
    },
    { rootMargin: '-8% 0px' }
  )
  listeners.set(element, listener)
  observer.observe(element)
  return () => {
    listeners.delete(element)
    observer?.unobserve(element)
  }
}
