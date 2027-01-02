import { onEnd } from './island'

/** Something that islands tell each other, without knowing who listens. */
export function createSignal<T = void>() {
  const listeners = new Set<(detail: T) => void>()
  return {
    emit(detail: T) {
      for (const listener of listeners) {
        try {
          listener(detail)
        } catch (error) {
          reportError(error)
        }
      }
    },
    on(listener: (detail: T) => void, signal: AbortSignal) {
      listeners.add(listener)
      onEnd(signal, () => listeners.delete(listener))
    }
  }
}

/** A shell of light down the corridor. */
export const pulse = createSignal<'white' | 'red'>()
/** A key in the terminal. */
export const keystroke = createSignal()
/** Runs the intro again. */
export const replay = createSignal()
/** The page is back after the terminal covered all of it. */
export const uncover = createSignal()
/** Someone deleted everything. */
export const erase = createSignal()
/** Motion went on or off. */
export const motionChange = createSignal()
