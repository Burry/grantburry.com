import NumberFlow from 'number-flow'

import { getSettings, onSettings } from '@/lib/settings'
import { watchSight } from '@/lib/sight'

/** Digits that belong to a name, such as the one in Me4U, stay as they are. */
const NUMBER = /(?<![\p{L}\d.,])(\d[\d,]*\d(?:\.\d+)?|\d(?:\.\d+)?)/u

/** Lets `hdr-ink` reach the digits, which live in a shadow tree. */
const INK = `
  .digit__num, .symbol__value {
    background-image: var(--ink-image, none);
    background-clip: text;
    color: var(--ink-color, inherit);
  }
`

/** A number that rolls up from zero in view, and back down out of it. */
function roll(text: string, ink: CSSStyleSheet) {
  const [whole = '', fraction = ''] = text.split('.')
  const number = Number(text.replaceAll(',', ''))
  const flow = new NumberFlow()
  flow.className = 'numeral'
  flow.locales = 'en-US'
  flow.format = {
    minimumIntegerDigits: whole.replaceAll(',', '').length,
    minimumFractionDigits: fraction.length,
    useGrouping: whole.includes(',')
  }
  // The Motion setting decides, and it starts from that preference.
  flow.respectMotionPreference = false
  flow.update(number)
  if (flow.shadowRoot) flow.shadowRoot.adoptedStyleSheets = [ink]
  const stop = watchSight(flow, (visible) => flow.update(visible ? number : 0))
  return { flow, stop }
}

/** Every number of the page, for as long as motion is on. */
export function rollNumbers() {
  const ink = new CSSStyleSheet()
  ink.replaceSync(INK)
  const still = document.querySelectorAll<HTMLElement>('.numeral')
  let undo: (() => void)[] = []

  const update = () => {
    for (const back of undo) back()
    undo = []
    if (!getSettings().motion) return
    for (const word of still) {
      const text = word.textContent
      const read = document.createElement('span')
      read.className = 'sr-only'
      read.textContent = text
      const shown = document.createElement('span')
      shown.ariaHidden = 'true'
      const stops = text.split(NUMBER).map((part, index) => {
        if (index % 2 === 0) {
          shown.append(part)
          return () => {}
        }
        const { flow, stop } = roll(part, ink)
        shown.append(flow)
        return stop
      })
      word.replaceWith(read, shown)
      undo.push(() => {
        for (const stop of stops) stop()
        read.remove()
        shown.replaceWith(word)
      })
    }
  }
  update()
  onSettings(update)
}
