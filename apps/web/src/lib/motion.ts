import { motionChange } from './signals'

const KEY = 'motion'

/** Whether anything moves. `index.html` decides that before the first paint. */
export const moves = () => document.documentElement.dataset.motion !== 'off'

function apply(on: boolean) {
  document.documentElement.dataset.motion = on ? 'on' : 'off'
  motionChange.emit()
}

export function setMotion(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off')
  } catch {
    // Storage can be blocked. The choice then lasts until the page closes.
  }
  apply(on)
}

function isChosen() {
  try {
    return localStorage.getItem(KEY) !== null
  } catch {
    return true
  }
}

/** Until someone makes a choice here, the one in their system settings counts. */
export function followSystem(signal: AbortSignal) {
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  still.addEventListener('change', () => isChosen() || apply(!still.matches), {
    signal
  })
}
