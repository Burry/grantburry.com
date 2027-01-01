/** Where pictures and recordings switch to their narrow version. */
export const NARROW = '(width < 34rem)'

/** Where the terminal fills the screen. The `full` variant in CSS is the same. */
export const FULL = '(pointer: coarse) or (width < 48rem) or (height < 30rem)'

const COARSE = '(pointer: coarse)'
export const touches = () => matchMedia(COARSE).matches
