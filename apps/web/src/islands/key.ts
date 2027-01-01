import { type Island, need, onEnd } from '@/lib/island'
import { emit } from '@/lib/signals'

/** How long the button says what happened. */
const NOTICE = 2500

/** Copies the key, and says so on the button, aloud and in light. */
export const key: Island = (section, signal) => {
  const button = need(section, '[data-copy]')
  const status = need(section, '[role="status"]')
  const text = `${need(section, 'pre').textContent}\n`
  const label = button.textContent
  let timer: ReturnType<typeof setTimeout> | undefined

  const reset = () => {
    clearTimeout(timer)
    button.textContent = label
    status.textContent = ''
  }
  const say = (short: string, aloud: string, color: 'white' | 'red') => {
    if (signal.aborted) return
    clearTimeout(timer)
    button.textContent = short
    status.textContent = aloud
    emit('pulse', { color })
    timer = setTimeout(reset, NOTICE)
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      say('Copied', 'The key is on your clipboard.', 'white')
    } catch {
      say('Copy failed', 'The browser refused access to the clipboard.', 'red')
    }
  }
  button.addEventListener('click', () => void copy(), { signal })
  onEnd(signal, reset)
}
