import { useSyncExternalStore } from 'react'

export interface Settings {
  motion: boolean
  hdr: boolean
  /** Whether the command prompt is unfolded. */
  prompt: boolean
}

const KEY = 'settings'
const DEFAULTS: Settings = { motion: true, hdr: true, prompt: true }
const listeners = new Set<() => void>()
let current: Settings | undefined

function load(): Settings {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const initial = {
    ...DEFAULTS,
    motion: !reduced,
    // Across a phone, the open prompt is a bar, and Safari paints everything
    // below a bar in one colour.
    prompt: matchMedia('(min-width: 48rem)').matches
  }
  try {
    const saved = JSON.parse(
      localStorage.getItem(KEY) ?? '{}'
    ) as Partial<Settings>
    return { ...initial, ...saved }
  } catch {
    return initial
  }
}

export function getSettings(): Settings {
  current ??= load()
  return current
}

export function setSetting(name: keyof Settings, value: boolean) {
  current = { ...getSettings(), [name]: value }
  document.documentElement.dataset[name] = value ? 'on' : 'off'
  try {
    localStorage.setItem(KEY, JSON.stringify(current))
  } catch {
    // Storage can be blocked. The choice then lasts until the page closes.
  }
  for (const listener of listeners) listener()
}

export function onSettings(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useSettings = () =>
  useSyncExternalStore(onSettings, getSettings, () => DEFAULTS)
