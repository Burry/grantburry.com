/** Where pictures and recordings switch to their narrow version. */
export const NARROW = '(width < 34rem)'

/** Where the terminal fills the screen. The `full` variant in CSS is the same. */
export const FULL = '(pointer: coarse) or (width < 48rem) or (height < 30rem)'

/** Displays that go past white. */
export const BRIGHT = '(dynamic-range: high)'

export const touches = () => matchMedia('(pointer: coarse)').matches

/** What starts fast and lands softly, such as a box that unfolds. */
export const EASE_OUT = 'cubic-bezier(0.2, 0.8, 0.2, 1)'

/** Tells when a CSS pixel gets more or fewer of the display's, like on another one. */
export function onDensity(react: () => void, signal: AbortSignal) {
  const now = matchMedia(`(resolution: ${devicePixelRatio}dppx)`)
  const change = () => {
    react()
    onDensity(react, signal)
  }
  now.addEventListener('change', change, { once: true, signal })
}
