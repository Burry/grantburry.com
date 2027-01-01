import { getSettings } from './settings'

/** Anything taller than this part of the screen breaks into what is in it. */
const WHOLE = 0.3
/** More pieces than this would only slow the fall. */
const MOST = 90
const FALL = 950
/** The time in which everything lets go. */
const SPREAD = 1100
const SILENCE = 700
/** How long the terminal falls before anything else does. */
const HEAD_START = 450

const shown = (element: Element) => {
  const { top, bottom, width, height } = element.getBoundingClientRect()
  return width > 0 && height > 0 && bottom > 0 && top < innerHeight
}

/** What is on the screen, in pieces small enough to fall on their own. */
function piecesOf(element: Element): Element[] {
  if (!shown(element)) return []
  const { height } = element.getBoundingClientRect()
  const within =
    element instanceof SVGElement ? [] : Array.from(element.children)
  if (height < innerHeight * WHOLE || within.length === 0) return [element]
  return within.flatMap(piecesOf)
}

/**
 * Everything on the screen loses its grip and falls, first the terminal and then
 * the rest from the bottom up. The page is of no use afterwards, so show
 * something else when this is over.
 */
export async function crash() {
  const root = document.getElementById('root')
  if (!root || !getSettings().motion) return
  // On a phone, the page was hidden behind the terminal.
  delete document.documentElement.dataset.covered
  const dock = root.querySelector('.dock')
  const parts = Array.from(root.children).filter((child) => child !== dock)
  const letters = root.querySelector('[data-letters]')
  const pieces = parts.flatMap(piecesOf).slice(0, MOST)

  const drop = (piece: Element, delay: number, turn: number) => {
    const { top } = piece.getBoundingClientRect()
    const way = innerHeight * 1.3 - Math.max(0, top)
    return piece.animate(
      { transform: ['none', `translateY(${way}px) rotate(${turn}deg)`] },
      {
        duration: FALL,
        delay,
        // Falling starts slowly and doesn't stop.
        easing: 'cubic-bezier(0.5, 0, 0.9, 0.55)',
        fill: 'forwards'
      }
    ).finished
  }
  const tilt = (most: number) => (Math.random() - 0.5) * most
  const falls = [
    ...(dock ? [drop(dock, 0, tilt(12))] : []),
    ...[...pieces, ...(letters ? [letters] : [])].map((piece) => {
      const { bottom } = piece.getBoundingClientRect()
      const height = 1 - Math.min(1, bottom / innerHeight)
      const wait = (height * 0.7 + Math.random() * 0.3) * SPREAD
      return drop(piece, HEAD_START + wait, tilt(50))
    }),
    // What is left are the frames they were in.
    ...parts.filter(shown).map((part) => drop(part, HEAD_START + SPREAD, 0))
  ]
  await Promise.allSettled(falls)
  root.style.visibility = 'hidden'
  await new Promise((resolve) => setTimeout(resolve, SILENCE))
  root.style.visibility = ''
}
