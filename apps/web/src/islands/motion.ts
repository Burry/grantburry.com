import type { Island } from '@/lib/island'
import { getSettings, setSetting } from '@/lib/settings'
import { on } from '@/lib/signals'

/** The switch for everything that moves. */
export const motion: Island = (button, signal) => {
  const update = () =>
    button.setAttribute('aria-pressed', String(getSettings().motion))
  button.addEventListener(
    'click',
    () => setSetting('motion', !getSettings().motion),
    { signal }
  )
  on('settings', update, signal)
  update()
}
