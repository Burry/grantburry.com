import { type Island, observe, onEnd } from '@/lib/island'
import { NARROW } from '@/lib/media'
import { getSettings } from '@/lib/settings'
import { on } from '@/lib/signals'

/**
 * Plays a recording over its picture for as long as any of it is on screen.
 * Out of sight it gives its decoder back, because phones only have a few.
 *
 * Browsers refuse to play to save power, and Safari also pauses by itself. So
 * everything that could change its mind leads to another try. Until one works,
 * the picture shows through.
 */
export const recording: Island = (element, signal) => {
  const video = element as HTMLVideoElement
  const narrow = matchMedia(NARROW)
  const { clip = '', clipNarrow = clip } = video.dataset
  let seen = false

  const play = () => {
    if (video.hasAttribute('src') && video.paused && !document.hidden)
      video.play().catch(() => {})
  }
  const stop = () => {
    if (!video.hasAttribute('src')) return
    video.removeAttribute('src')
    video.load()
  }
  const update = () => {
    if (!seen || !getSettings().motion || signal.aborted) return stop()
    const source = narrow.matches ? clipNarrow : clip
    if (video.getAttribute('src') !== source) {
      // Safari only trusts a silent recording if it is silent before it loads.
      video.muted = true
      video.src = source
    }
    play()
  }

  observe(
    new IntersectionObserver((entries) => {
      seen = entries.at(-1)?.isIntersecting ?? false
      update()
    }),
    [video],
    signal
  )
  on('settings', update, signal)
  narrow.addEventListener('change', update, { signal })
  video.addEventListener('canplay', play, { signal })
  document.addEventListener('visibilitychange', play, { signal })
  for (const event of ['pageshow', 'pointerup', 'keydown'])
    addEventListener(event, play, { signal, passive: true })
  onEnd(signal, stop)
}
