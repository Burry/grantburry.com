import { onEnd } from './island'

/** How long to wait after each failure, in milliseconds. */
const WAITS = [300, 1000, 3000, 8000, 20_000]
/** One of them can be a hiccup, and after more someone should know. */
const HICCUPS = 2
/** The page never renews itself twice within this time. */
const RENEWAL = 60_000
const KEY = 'renewed'

interface Renewal {
  at: number
  /** The terminal was open. */
  terminal: boolean
}

function lastRenewal(): Renewal | undefined {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? '') as Renewal
  } catch {
    return undefined
  }
}

/** Waits for some time, or until the connection is back. */
async function pause(time: number, signal: AbortSignal) {
  const waiting = new AbortController()
  const either = AbortSignal.any([signal, waiting.signal])
  await new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, time)
    addEventListener('online', () => resolve(), { signal: either })
    onEnd(either, () => {
      clearTimeout(timer)
      resolve()
    })
  })
  waiting.abort()
}

/** A deployment renames the files of the page, and drops those it replaces. */
async function isOutdated() {
  const entry = document.querySelector('script[type="module"][src]')
  const response = await fetch('/', { cache: 'no-store' })
  const page = response.ok && (await response.text())
  return Boolean(entry && page && !page.includes(entry.getAttribute('src')!))
}

/** Gets the new version of the page, which the browser opens where this one was. */
function renew() {
  if (Date.now() - (lastRenewal()?.at ?? 0) < RENEWAL) return false
  const terminal = 'terminal' in document.documentElement.dataset
  const renewal: Renewal = { at: Date.now(), terminal }
  try {
    sessionStorage.setItem(KEY, JSON.stringify(renewal))
  } catch {
    // Without a memory, this could go on forever.
    return false
  }
  location.reload()
  return true
}

/** Whether the terminal was open before the page renewed itself. */
export function wasOpen() {
  const last = lastRenewal()
  if (!last?.terminal) return false
  sessionStorage.setItem(KEY, JSON.stringify({ ...last, terminal: false }))
  return true
}

/**
 * Downloads a part of the page. When that fails it tries again, and gets a new
 * page if this one is outdated. `onTrouble` hears when it takes longer.
 */
export async function load<T>(
  download: () => Promise<T>,
  signal: AbortSignal,
  onTrouble = () => {}
): Promise<T> {
  for (const [failures, wait] of WAITS.entries()) {
    try {
      return await download()
    } catch (error) {
      if (signal.aborted) throw error
      console.warn('A part of the page failed to load:', error)
    }
    if (failures + 1 >= HICCUPS) {
      const outdated = await isOutdated().catch(() => false)
      // The next page takes it from here.
      if (outdated && !signal.aborted && renew()) await new Promise(() => {})
      onTrouble()
    }
    await pause(wait, signal)
    signal.throwIfAborted()
  }
  return download()
}
