import type { WTerm } from '@wterm/dom'

const WIPE = 420
const STEP = 18
/** However much there is, the last line starts by now. */
const SPREAD = 450

/** The line the cursor is on, counted from the start of the scrollback. */
export function lineOf({ bridge }: WTerm) {
  if (!bridge) return 0
  return bridge.getScrollbackCount() + bridge.getCursor().row
}

/**
 * Draws the lines from `first` up to the cursor from left to right, each behind
 * a light. Returns a way to finish early.
 */
export function reveal(terminal: WTerm, first: number, failed: boolean) {
  const { bridge, element } = terminal
  if (!bridge) return () => {}
  const rows = Array.from(element.querySelectorAll<HTMLElement>('.term-row'))
  // Only the end of a long scrollback is in the page.
  const total = bridge.getScrollbackCount() + bridge.getRows()
  const start = Math.max(0, rows.length - total + first)
  const fresh = rows
    .slice(start, rows.length - total + lineOf(terminal) + 1)
    .filter((row) => row.textContent.trim())
  const step = Math.min(STEP, SPREAD / fresh.length)

  const animations = fresh.flatMap((row, index) => {
    row.toggleAttribute('data-failed', failed)
    const timing = {
      duration: WIPE,
      delay: index * step,
      easing: 'cubic-bezier(0.3, 0.7, 0.3, 1)',
      fill: 'backwards'
    } as const
    return [
      row.animate(
        [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }],
        timing
      ),
      row.animate(
        [
          { opacity: 1, transform: 'translateX(-100%)' },
          { opacity: 1, offset: 0.7 },
          { opacity: 0, transform: 'none' }
        ],
        { ...timing, pseudoElement: '::after' }
      )
    ]
  })
  return () => {
    for (const animation of animations) animation.finish()
  }
}
