import { type RefObject, useEffect } from 'react'

/**
 * Tells blocks of light in a group where the middle of the screen is, seen from
 * their top left corner. Scrolling only changes their vertical angle, and CSS
 * does that. Where they sit across the page changes with the layout.
 */
export function usePerspective(
  ref: RefObject<HTMLElement | null>,
  selector: string
) {
  useEffect(() => {
    const group = ref.current
    if (!group) return
    const measure = () => {
      const middle = document.documentElement.clientWidth / 2
      for (const block of group.querySelectorAll<HTMLElement>(selector)) {
        const box = block.getBoundingClientRect()
        const { style } = block
        style.setProperty('--x', `${middle - box.left}px`)
        // The corridor is as tall as 100vh, whatever Safari's controls do.
        style.setProperty('--y', `calc(50vh - ${box.top + scrollY}px)`)
        style.setProperty('--width', `${box.width}px`)
      }
      group.dataset.measured = ''
    }
    const observer = new ResizeObserver(measure)
    observer.observe(document.documentElement)
    observer.observe(group)
    return () => observer.disconnect()
  }, [ref, selector])
}
