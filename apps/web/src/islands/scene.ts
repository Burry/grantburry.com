import { type Island, need, onEnd } from '@/lib/island'
import { load } from '@/lib/load'
import { getSettings } from '@/lib/settings'
import { on } from '@/lib/signals'
import { playFallback } from '@/wordmark/fallback'
import { foldedAt } from '@/wordmark/place'

/** How long the intro waits for the scene, before it goes ahead without. */
const PATIENCE = 2500

/** Starts the scene where there is a GPU for it, and the flat intro elsewhere. */
export const scene: Island = (element, signal) => {
  const root = document.documentElement
  const canvases = {
    grid: need<HTMLCanvasElement>(element, '[data-grid]'),
    wordmark: need<HTMLCanvasElement>(element, '[data-letters]')
  }
  const flat = () => !('gpu' in root.dataset)
  let waiting = root.dataset.intro === 'pending'

  const fallBack = () => {
    if (waiting && !signal.aborted) playFallback(signal)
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
  addEventListener('scroll', dock, { signal, passive: true })
  on(
    'replay',
    () => {
      if (flat() && getSettings().motion) playFallback(signal)
    },
    signal
  )

  async function start() {
    const force = new URLSearchParams(location.search).has('software')
    try {
      const { mountScene } = await load(() => import('@/scene/mount'), signal)
      const started = await mountScene(canvases, {
        settled: !waiting,
        force,
        signal
      })
      if (!started) return fallBack()
      waiting = false
      root.dataset.intro = 'done'
    } catch (error) {
      console.warn('The scene failed to start:', error)
      fallBack()
    } finally {
      clearTimeout(timer)
    }
  }
  void start()
}
