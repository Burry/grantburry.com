import { type Island, need, onEnd } from '@/lib/island'
import { pulse } from '@/lib/signals'

/** How long the button says what happened. */
const NOTICE = 2500

/** Copies the key, and says so on the button, aloud and in light. */
export const key: Island = (section, signal) => {
  const button = need(section, '[data-copy]')
  const status = need(section, '[role="status"]')
  const text = `${need(section, 'pre').textContent}\n`
  const label = button.textContent
  let timer: ReturnType<typeof setTimeout> | undefined

  const say = (short: string, aloud: string) => {
    clearTimeout(timer)
    button.textContent = short
    status.textContent = aloud
  }
  const reset = () => say(label, '')

  async function copy() {
    const copied = await navigator.clipboard.writeText(text).then(
      () => true,
      () => false
    )
    if (signal.aborted) return
    if (copied) say('Copied', 'The key is on your clipboard.')
    else say('Copy failed', 'The browser refused access to the clipboard.')
    pulse.emit(copied ? 'white' : 'red')
    timer = setTimeout(reset, NOTICE)
  }
  button.addEventListener('click', () => void copy(), { signal })
  onEnd(signal, reset)
}
