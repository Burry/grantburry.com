import { type Island, onEnd, whenNear } from '@/lib/island'
import { getSettings } from '@/lib/settings'
import { on } from '@/lib/signals'

/** Rolls the numbers in a word, for as long as motion is on. */
export const numbers: Island = (word, signal) => {
  const text = word.textContent
  let parts: Node[] | undefined
  const moves = () => getSettings().motion && !signal.aborted

  async function update() {
    if (!moves()) {
      word.textContent = text
      return
    }
    const { rolling } = await import('./rolling')
    parts ??= rolling(text, signal)
    if (moves()) word.replaceChildren(...parts)
  }
  // Without the download, the text just stays as it is.
  const attempt = () => void update().catch(() => {})
  onEnd(signal, attempt)
  const start = () => {
    on('settings', attempt, signal)
    attempt()
  }
  whenNear(word, start, signal)
}
