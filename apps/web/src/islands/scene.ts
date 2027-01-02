import { type Island, need, onEnd } from '@/lib/island'
import { load } from '@/lib/load'
import { moves } from '@/lib/motion'
import { replay } from '@/lib/signals'
import { createFallback } from '@/wordmark/fallback'
import { foldedAt } from '@/wordmark/place'

/** How long the intro waits for the scene, before it goes ahead without. */
const PATIENCE = 2500

/** Starts the scene where there is a GPU for it, and the flat intro elsewhere. */
export const scene: Island = (element, signal) => {
  const root = document.documentElement
  const canvases = {
    grid: need(element, '[data-grid]', HTMLCanvasElement),
    wordmark: need(element, '[data-letters]', HTMLCanvasElement)
  }
  const flat = () => !('gpu' in root.dataset)
  const playFlat = createFallback(signal)
  let waiting = root.dataset.intro === 'pending'

  const fallBack = () => {
    if (waiting) playFlat()
    waiting = false
  }
  const timer = setTimeout(fallBack, PATIENCE)
  onEnd(signal, () => clearTimeout(timer))

  // The scene docks the logo itself.
  const dock = () => {
    if (flat())
      root.toggleAttribute('data-docked', foldedAt(scrollY, innerHeight) === 1)
  }
  dock()
  window.addEventListener('scroll', dock, { signal, passive: true })
  replay.on(() => {
    if (flat() && moves()) playFlat()
  }, signal)

  async function start() {
    try {
      const { mountScene } = await load(() => import('@/scene/mount'), signal)
      const isSettled = () => !waiting
      const onLost = () => void start()
      if (await mountScene(canvases, { isSettled, onLost }, signal)) {
        waiting = false
        root.dataset.intro = 'done'
      }
    } catch (error) {
      console.warn('The scene failed to start:', error)
    }
    clearTimeout(timer)
    fallBack()
  }
  void start()
}
