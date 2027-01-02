import { watch } from '@/lib/island'
import { splitNumbers } from '@/lib/text'

/** A digit, and a strip of those that pass on the way there from zero. */
function reel(digit: string) {
  const shown = document.createElement('span')
  const strip = Array.from({ length: Number(digit) + 1 }, (_, step) => step)
  shown.className = 'reel'
  shown.dataset.digit = digit
  shown.dataset.strip = strip.join('\n')
  shown.style.setProperty('--digit', digit)
  return shown
}

/**
 * A number that rolls up from zero as it comes into view, and back down as it
 * leaves. It is as wide either way, so nothing around it moves.
 */
function roll(text: string, signal: AbortSignal) {
  const number = document.createElement('span')
  number.className = 'reels'
  number.append(
    ...Array.from(text, (part) => (/\d/u.test(part) ? reel(part) : part))
  )
  const turn = (seen: boolean) => number.toggleAttribute('data-rolled', seen)
  watch(number, turn, signal, '-8% 0px')
  return number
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
