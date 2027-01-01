import NumberFlow from 'number-flow'

import { observe } from '@/lib/island'
import { splitNumbers } from '@/lib/text'

/** Lets `hdr-ink` reach the digits, which live in a shadow tree. */
const ink = new CSSStyleSheet()
ink.replaceSync(`
  .digit__num, .symbol__value {
    background-image: var(--ink-image, none);
    background-clip: text;
    color: var(--ink-color, inherit);
  }
`)

/**
 * A number that rolls up from zero as it comes into view, and back down as it
 * leaves. It has as many digits either way, so nothing around it moves.
 */
function roll(text: string, signal: AbortSignal) {
  const [whole = '', fraction = ''] = text.split('.')
  const value = Number(text.replaceAll(',', ''))
  const flow = new NumberFlow()
  flow.locales = 'en-US'
  flow.format = {
    minimumIntegerDigits: whole.replaceAll(',', '').length,
    minimumFractionDigits: fraction.length,
    useGrouping: whole.includes(',')
  }
  // The Motion setting decides, and it starts from that preference.
  flow.respectMotionPreference = false
  flow.update(value)
  if (flow.shadowRoot) flow.shadowRoot.adoptedStyleSheets = [ink]
  observe(
    new IntersectionObserver(
      (entries) => flow.update(entries.at(-1)?.isIntersecting ? value : 0),
      { rootMargin: '-8% 0px' }
    ),
    [flow],
    signal
  )
  return flow
}

/** The word as it is for screen readers, and the one that moves for others. */
export function rolling(text: string, signal: AbortSignal) {
  const read = document.createElement('span')
  read.className = 'sr-only'
  read.textContent = text
  const shown = document.createElement('span')
  shown.setAttribute('aria-hidden', 'true')
  shown.append(
    ...splitNumbers(text).map((part, index) =>
      index % 2 ? roll(part, signal) : part
    )
  )
  return [read, shown]
}
