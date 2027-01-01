import { expand } from './expand'
import { STACKED } from './letters'

const SECONDS = 1.9

/** Plays the intro on the flat wordmark, for machines without the scene. */
export function playFallback(signal: AbortSignal) {
  const root = document.documentElement
  const stacked = matchMedia(STACKED).matches
  const paths = new Map(
    Array.from(
      document.querySelectorAll<SVGPathElement>('[data-letter]'),
      (path) => [path.dataset.letter, path]
    )
  )
  const start = performance.now()

  function step(now: number) {
    const progress = signal.aborted ? 1 : (now - start) / 1000 / SECONDS
    for (const pose of expand(progress, stacked)) {
      const { letter, blocks } = pose
      const wordX = letter.word && !stacked ? 420 : 0
      const wordY = letter.word && stacked ? 116 : 0
      const x = pose.x - wordX
      const y = pose.y - wordY
      paths
        .get(`${letter.word}:${letter.x}`)
        ?.setAttribute(
          'd',
          blocks
            .map((b) => `M${x + b.x} ${y + b.y}h${b.w}v${b.h}h${-b.w}z`)
            .join('')
        )
    }
    root.dataset.intro = 'done'
    if (progress < 1) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}
