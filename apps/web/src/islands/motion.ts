import type { Island } from '@/lib/island'
import { followSystem, moves, setMotion } from '@/lib/motion'
import { motionChange } from '@/lib/signals'

/** The switch for everything that moves. */
export const motion: Island = (button, signal) => {
  const update = () => button.setAttribute('aria-pressed', String(moves()))
  button.addEventListener('click', () => setMotion(!moves()), { signal })
  motionChange.on(update, signal)
  followSystem(signal)
  update()
}
