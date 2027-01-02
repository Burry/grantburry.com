import { onEnd } from './island'

/**
 * Returns a way to draw the next frame, and every one after that for as long as
 * `draw` returns true. It gets the seconds since the last, or 0 after a pause.
 */
export function createLoop(draw: (dt: number) => boolean, signal: AbortSignal) {
  let request = 0
  let last: number | undefined

  function step(now: number) {
    request = 0
    const dt = (now - (last ?? now)) / 1000
    const more = draw(dt)
    last = more ? now : undefined
    if (more) invalidate()
  }
  function invalidate() {
    if (!request && !signal.aborted) request = requestAnimationFrame(step)
  }
  onEnd(signal, () => cancelAnimationFrame(request))
  return invalidate
}

export const wait = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms)
  })
