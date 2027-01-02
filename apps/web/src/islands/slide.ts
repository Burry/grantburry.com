import { type Island, need, onEnd } from '@/lib/island'
import { EASE_OUT } from '@/lib/media'
import { moves } from '@/lib/motion'

/** Unfolds the graduation slide, which isn't downloaded before that. */
export const slide: Island = (button, signal) => {
  const panel = need(document, '#slide')
  let open = false
  let animation: Animation | undefined

  const show = (next: boolean) => {
    // In the middle of an animation, it turns around from where it is.
    const from = panel.offsetHeight
    animation?.cancel()
    open = next
    button.setAttribute('aria-expanded', String(open))
    panel.hidden = false
    const to = open ? panel.offsetHeight : 0
    const end = () => {
      panel.hidden = !open
    }
    if (!moves() || signal.aborted) {
      end()
      return
    }
    animation = panel.animate(
      { height: [`${from}px`, `${to}px`] },
      { duration: 350, easing: EASE_OUT }
    )
    animation.addEventListener('finish', end)
  }
  button.addEventListener('click', () => show(!open), { signal })
  onEnd(signal, () => show(false))
}
