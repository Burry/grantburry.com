import { useEffect, useRef } from 'react'

import { getSettings } from '@/lib/settings'
import { on } from '@/lib/signals'
import { playFallback } from '@/wordmark/fallback'

const PATIENCE = 2500

export function Scene() {
  const canvas = useRef<HTMLCanvasElement>(null)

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

    async function start(element: HTMLCanvasElement) {
      const force = new URLSearchParams(location.search).has('software')
      try {
        const { mountScene } = await import('@/scene/mount')
        const end = await mountScene(element, { settled: !waiting, force })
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
    if (canvas.current) void start(canvas.current)

    return () => {
      gone.abort()
      clearTimeout(timer)
      stop()
      dispose?.()
    }
  }, [])

  return (
    <canvas
      ref={canvas}
      aria-hidden="true"
      className="gpu:opacity-100 pointer-events-none fixed inset-0 -z-10 size-full opacity-0 transition-opacity duration-300 print:hidden forced-colors:hidden"
    />
  )
}
