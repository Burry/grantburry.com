import { type Island, onEnd } from '@/lib/island'

/** Turns a card over while a mouse is on it, and with each tap or key. */
export const twoSided: Island = (button, signal) => {
  const turn = (over: boolean) =>
    button.setAttribute('aria-pressed', String(over))
  const hover = (over: boolean) => (event: PointerEvent) => {
    if (event.pointerType === 'mouse') turn(over)
  }
  button.addEventListener('pointerenter', hover(true), { signal })
  button.addEventListener('pointerleave', hover(false), { signal })
  button.addEventListener(
    'click',
    () => turn(button.getAttribute('aria-pressed') === 'false'),
    { signal }
  )
  onEnd(signal, () => turn(false))
}
