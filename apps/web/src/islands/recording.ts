import { type Island, onEnd, watch } from '@/lib/island'
import { NARROW } from '@/lib/media'
import { moves } from '@/lib/motion'
import { motionChange } from '@/lib/signals'

/** How far from the screen a recording gets ready. */
const NEAR = '50% 0px'
/** How long it has to stay there for that, in milliseconds. */
const LINGER = 120

/**
 * Plays a recording over its picture for as long as any of it is on screen.
 * Phones only have a few decoders, so it asks for one shortly before it comes
 * into view, and gives it back some way after. Both take long enough to drop
 * frames, which is why neither happens at the edge of the screen, nor for
 * recordings that only fly past.
 *
 * Browsers refuse to play to save power, and Safari also pauses by itself. So
 * everything that could change its mind leads to another try. Until one works,
 * the picture shows through.
 */
export const recording: Island = (video, signal) => {
  if (!(video instanceof HTMLVideoElement)) return
  const narrow = matchMedia(NARROW)
  const { clip = '', clipNarrow = clip } = video.dataset
  let near = false
  let seen = false
  let arriving: ReturnType<typeof setTimeout> | undefined

  const play = () => {
    if (!video.hasAttribute('src') || document.hidden) return
    if (!seen) video.pause()
    else if (video.paused) video.play().catch(() => {})
  }
  const stop = () => {
    if (!video.hasAttribute('src')) return
    video.removeAttribute('src')
    video.load()
  }
  const update = () => {
    if (!near || !moves()) {
      stop()
      return
    }
    const source = narrow.matches ? clipNarrow : clip
    if (video.getAttribute('src') !== source) {
      // Safari only trusts a silent recording if it is silent before it loads.
      video.muted = true
      video.src = source
    }
    play()
  }

  const approach = (now: boolean) => {
    near = now
    clearTimeout(arriving)
    if (near) arriving = setTimeout(update, LINGER)
    else update()
  }
  const see = (now: boolean) => {
    seen = now
    play()
  }
  watch(video, approach, signal, NEAR)
  watch(video, see, signal)
  motionChange.on(update, signal)
  narrow.addEventListener('change', update, { signal })
  video.addEventListener('canplay', play, { signal })
  document.addEventListener('visibilitychange', play, { signal })
  for (const event of ['pageshow', 'pointerup', 'keydown'])
    window.addEventListener(event, play, { signal, passive: true })
  onEnd(signal, () => {
    clearTimeout(arriving)
    stop()
  })
}
