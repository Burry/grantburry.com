import { all, onEnd } from '@/lib/island'
import { createLoop } from '@/lib/loop'

import { expand } from './expand'
import {
  LINE_WIDTH,
  pathOf,
  STACK_OFFSET,
  STACKED,
  WORD_WIDTH
} from './letters'

const SECONDS = 1.9

/** Returns a way to play the intro on the flat wordmark, without the scene. */
export function createFallback(signal: AbortSignal) {
  const root = document.documentElement
  const stacked = matchMedia(STACKED)
  const paths = new Map(
    all(document, '[data-letter]').map((path) => [path.dataset.letter, path])
  )
  let progress = 1

  function show() {
    const second = stacked.matches
      ? { x: 0, y: STACK_OFFSET }
      : { x: LINE_WIDTH - WORD_WIDTH, y: 0 }
    for (const { letter, blocks, x, y } of expand(progress, stacked.matches)) {
      const from = letter.word ? second : { x: 0, y: 0 }
      paths
        .get(`${letter.word}:${letter.x}`)
        ?.setAttribute('d', pathOf(blocks, x - from.x, y - from.y))
    }
  }
  const invalidate = createLoop((dt) => {
    progress = Math.min(1, progress + dt / SECONDS)
    show()
    root.dataset.intro = 'done'
    return progress < 1
  }, signal)
  onEnd(signal, () => {
    progress = 1
    show()
  })

  return () => {
    progress = 0
    invalidate()
  }
}
