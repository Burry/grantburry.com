import { emit } from './signals'

export interface Settings {
  motion: boolean
}

const KEY = 'settings'
let current: Settings | undefined

function load(): Settings {
  const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches
  try {
    const saved = JSON.parse(
      localStorage.getItem(KEY) ?? '{}'
    ) as Partial<Settings>
    return { motion: saved.motion ?? motion }
  } catch {
    return { motion }
  }
}

export const getSettings = (): Settings => (current ??= load())

export function setSetting(name: keyof Settings, value: boolean) {
  current = { ...getSettings(), [name]: value }
  document.documentElement.dataset[name] = value ? 'on' : 'off'
  try {
    localStorage.setItem(KEY, JSON.stringify(current))
  } catch {
    // Storage can be blocked. The choice then lasts until the page closes.
  }
  emit('settings')
}
