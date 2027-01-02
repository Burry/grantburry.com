import { load } from '@/lib/load'
import type { Exits, Terminal } from '@/shell/terminal'

// A shell is several times the size of the rest of the page.
const download = () => import('@/shell/terminal')

/** Fetches it before someone opens it, without minding if that fails. */
export const preload = () => void download().catch(() => {})

/** Starts the terminal when it is first needed, or the next time if that failed. */
export function lazyTerminal(
  panel: HTMLElement,
  exits: Exits,
  signal: AbortSignal
) {
  let running: Promise<Terminal> | undefined

  const note = (text: string) => {
    const line = document.createElement('p')
    line.className = 'p-5 text-sm text-muted-foreground'
    line.textContent = text
    panel.replaceChildren(line)
  }
  async function start() {
    note('Starting the shell…')
    return load(
      async () => {
        const { startTerminal } = await download()
        return startTerminal(panel, exits, signal)
      },
      signal,
      () =>
        note('The shell is still on its way. It’ll start when it gets here.')
    )
  }

  return async (): Promise<Terminal | undefined> => {
    try {
      return await (running ??= start())
    } catch (error) {
      running = undefined
      if (!signal.aborted) {
        console.warn('The terminal failed to start:', error)
        note('The shell never got here. Close this and open it to try again.')
      }
      return undefined
    }
  }
}
