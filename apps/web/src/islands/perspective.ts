import { all, type Island, observe } from '@/lib/island'

/**
 * Tells the blocks of light in a group where the middle of the screen is, seen
 * from their top left corner. Scrolling only changes their vertical angle, and
 * CSS does that.
 */
export const perspective: Island = (group, signal) => {
  const root = document.documentElement
  const blocks = all(group, '.slab, .trophy')

  const measure = () => {
    const middle = root.clientWidth / 2
    const measured = blocks.map((block) => ({
      style: block.style,
      box: block.getBoundingClientRect()
    }))
    for (const { style, box } of measured) {
      const { left, top, width } = box
      style.setProperty('--x', `${middle - left}px`)
      // The corridor is as tall as 100vh, whatever Safari's controls do.
      style.setProperty('--y', `calc(50vh - ${top + scrollY}px)`)
      style.setProperty('--width', `${width}px`)
    }
    group.toggleAttribute('data-measured', true)
  }
  observe(new ResizeObserver(measure), [root, group], signal)
}
