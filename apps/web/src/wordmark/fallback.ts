import { expand } from './expand'
import {
  LINE_WIDTH,
  pathOf,
  STACK_OFFSET,
  STACKED,
  WORD_WIDTH
} from './letters'

const SECONDS = 1.9

/** Plays the intro on the flat wordmark, for machines without the scene. */
export function playFallback(signal: AbortSignal) {
  const root = document.documentElement
  const stacked = matchMedia(STACKED).matches
  const second = stacked
    ? { x: 0, y: STACK_OFFSET }
    : { x: LINE_WIDTH - WORD_WIDTH, y: 0 }
  const paths = new Map(
    Array.from(
      document.querySelectorAll<SVGPathElement>('[data-letter]'),
      (path) => [path.dataset.letter, path]
    )
  )
  const start = performance.now()

  function step(now: number) {
    const progress = signal.aborted ? 1 : (now - start) / 1000 / SECONDS
    for (const { letter, blocks, x, y } of expand(progress, stacked)) {
      const from = letter.word ? second : { x: 0, y: 0 }
      paths
        .get(`${letter.word}:${letter.x}`)
        ?.setAttribute('d', pathOf(blocks, x - from.x, y - from.y))
    }
    root.dataset.intro = 'done'
    if (progress < 1) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}
