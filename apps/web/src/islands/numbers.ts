import { type Island, onEnd, whenNear } from '@/lib/island'
import { moves } from '@/lib/motion'
import { motionChange } from '@/lib/signals'

/** Rolls the numbers in a word, for as long as motion is on. */
export const numbers: Island = (word, signal) => {
  const text = word.textContent
  let parts: Node[] | undefined
  const rolls = () => moves() && !signal.aborted

  async function update() {
    if (!rolls()) {
      word.textContent = text
      return
    }
    try {
      const { rolling } = await import('./rolling')
      parts ??= rolling(text, signal)
      if (rolls()) word.replaceChildren(...parts)
    } catch {
      // Without the download, the text just stays as it is.
    }
  }
  const start = () => {
    motionChange.on(() => void update(), signal)
    onEnd(signal, () => void update())
    void update()
  }
  whenNear(word, start, signal)
}
