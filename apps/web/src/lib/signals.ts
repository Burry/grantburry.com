export interface Signals {
  /** A shell of light down the corridor. */
  pulse: { color: 'white' | 'red' }
  /** A keystroke in the terminal. */
  key: undefined
  /** Runs the intro again. */
  replay: undefined
  /** A setting changed. */
  settings: undefined
  /** The page is back after the terminal covered all of it. */
  uncover: undefined
  /** Someone deleted everything. */
  erase: undefined
}

const channel = new EventTarget()

export function emit<K extends keyof Signals>(
  name: K,
  ...[detail]: Signals[K] extends undefined ? [] : [Signals[K]]
) {
  channel.dispatchEvent(new CustomEvent(name, { detail }))
}

export function on<K extends keyof Signals>(
  name: K,
  listener: (detail: Signals[K]) => void,
  signal: AbortSignal
) {
  channel.addEventListener(
    name,
    (event) => listener((event as CustomEvent<Signals[K]>).detail),
    { signal }
  )
}
