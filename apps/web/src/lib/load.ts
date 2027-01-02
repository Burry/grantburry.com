import { onEnd } from './island'

/** How long to wait after each failure, in milliseconds. */
const WAITS = [300, 1000, 3000, 8000, 20_000]
/** One of them can be a hiccup, and after more someone should know. */
const HICCUPS = 2
const RENEWED = 'renewed'
const REOPEN = 'reopen'

/** Waits for some time, or until the connection is back. */
async function pause(time: number, signal: AbortSignal) {
  const waiting = new AbortController()
  await new Promise<void>((resolve) => {
    setTimeout(resolve, time)
    window.addEventListener('online', () => resolve(), {
      signal: waiting.signal
    })
    onEnd(signal, resolve)
  })
  waiting.abort()
}

const isOnline = () =>
  fetch('/', { method: 'HEAD', cache: 'no-store' }).then(
    ({ ok }) => ok,
    () => false
  )

/**
 * Opens the page again where this one was. A deployment drops the files of the
 * last one, and older browsers never ask twice for a module that failed. Both
 * only need this once for each version of the page.
 */
function renew() {
  const version = document
    .querySelector('script[type="module"][src]')
    ?.getAttribute('src')
  if (!version) return false
  try {
    if (sessionStorage.getItem(RENEWED) === version) return false
    sessionStorage.setItem(RENEWED, version)
    if ('terminal' in document.documentElement.dataset)
      sessionStorage.setItem(REOPEN, '')
  } catch {
    // Without a memory, this could go on forever.
    return false
  }
  location.reload()
  return true
}

/** Whether the terminal was open before the page renewed itself. */
export function wasOpen() {
  try {
    const open = sessionStorage.getItem(REOPEN) !== null
    sessionStorage.removeItem(REOPEN)
    return open
  } catch {
    return false
  }
}

/**
 * Downloads a part of the page. When that fails it tries again, and then with
 * a new page. `onTrouble` hears when it takes longer.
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
      // The next page takes it from here.
      if ((await isOnline()) && !signal.aborted && renew())
        await new Promise(() => {})
      onTrouble()
    }
    await pause(wait, signal)
    signal.throwIfAborted()
  }
  return download()
}
