import { useEffect, useLayoutEffect, useRef } from 'react'

import { getSettings } from '@/lib/settings'
import { on } from '@/lib/signals'
import { holdZoom, trackReach } from '@/lib/viewport'
import type { Canvases } from '@/scene/mount'
import { playFallback } from '@/wordmark/fallback'

const PATIENCE = 2500

const canvas = 'gpu:opacity-100 opacity-0 transition-opacity duration-300'

export function Scene() {
  const grid = useRef<HTMLCanvasElement>(null)
  const wordmark = useRef<HTMLCanvasElement>(null)
  const corridor = useRef<HTMLDivElement>(null)

  useLayoutEffect(
    () => (corridor.current ? trackReach(corridor.current) : undefined),
    []
  )

  useEffect(holdZoom, [])

  useEffect(() => {
    const root = document.documentElement
    const intro = root.dataset.intro === 'pending'
    const gone = new AbortController()
    let waiting = intro
    let dispose: (() => void) | undefined

    const fallBack = () => {
      if (waiting && !gone.signal.aborted) playFallback(gone.signal)
      waiting = false
    }
    // The scene docks the logo itself. Without it, the flat one still appears.
    const dock = () => {
      if (dispose) return
      root.dataset.docked = scrollY > innerHeight * 0.62 ? 'yes' : 'no'
    }
    dock()
    window.addEventListener('scroll', dock, {
      passive: true,
      signal: gone.signal
    })
    const timer = setTimeout(fallBack, PATIENCE)
    const stop = on('replay', () => {
      if (!dispose && getSettings().motion) playFallback(gone.signal)
    })

    async function start(canvases: Canvases) {
      const force = new URLSearchParams(location.search).has('software')
      try {
        const { mountScene } = await import('@/scene/mount')
        // StrictMode mounts twice, and two scenes would fight over the canvas.
        if (gone.signal.aborted) return
        const end = await mountScene(canvases, { settled: !waiting, force })
        if (!end) return fallBack()
        if (gone.signal.aborted) return end()
        dispose = end
        waiting = false
        root.dataset.intro = 'done'
      } catch (error) {
        console.warn('The scene failed to start:', error)
        fallBack()
      } finally {
        clearTimeout(timer)
      }
    }
    if (grid.current && wordmark.current) {
      void start({ grid: grid.current, wordmark: wordmark.current })
    }

    return () => {
      gone.abort()
      clearTimeout(timer)
      stop()
      dispose?.()
    }
  }, [])

  return (
    <div aria-hidden="true" className="print:hidden forced-colors:hidden">
      <div className="corridor-page">
        <div ref={corridor} className="corridor">
          <canvas ref={grid} className={canvas} />
        </div>
      </div>
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-clip">
        <canvas
          ref={wordmark}
          data-letters
          className={`${canvas} absolute w-full`}
        />
      </div>
    </div>
  )
}
