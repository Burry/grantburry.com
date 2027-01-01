export interface Signals {
  /** A shell of light down the corridor. */
  pulse: { color: 'white' | 'red' }
  /** A keystroke. */
  key: undefined
  /** Runs the intro again. */
  replay: undefined
  /** The page is back after the terminal covered all of it. */
  uncover: undefined
  /** Someone deleted everything. */
  erase: undefined
}

type Listener<T> = (detail: T) => void

const listeners: { [K in keyof Signals]: Set<Listener<Signals[K]>> } = {
  pulse: new Set(),
  key: new Set(),
  replay: new Set(),
  uncover: new Set(),
  erase: new Set()
}

export function emit<K extends keyof Signals>(
  name: K,
  ...[detail]: Signals[K] extends undefined ? [] : [Signals[K]]
) {
  for (const listener of listeners[name]) listener(detail as Signals[K])
}

export function on<K extends keyof Signals>(
  name: K,
  listener: Listener<Signals[K]>
) {
  listeners[name].add(listener)
  return () => {
    listeners[name].delete(listener)
  }
}
