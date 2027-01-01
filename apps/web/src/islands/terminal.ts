import type { Exits, Terminal } from '@/shell/terminal'

// A shell is several times the size of the rest of the page.
const download = () => import('@/shell/terminal')

/** Fetches it before someone opens it, without minding if that fails. */
export const preload = () => void download().catch(() => {})

/** Starts the terminal the first time it is shown, or the next if that failed. */
export function lazyTerminal(
  panel: HTMLElement,
  exits: Exits,
  signal: AbortSignal
) {
  let running: Promise<Terminal> | undefined

  const note = (text: string) => {
    const line = document.createElement('p')
    line.className = 'text-muted-foreground p-5 text-sm'
    line.textContent = text
    panel.replaceChildren(line)
  }
  async function start() {
    note('Starting the shell…')
    const { startTerminal } = await download()
    return startTerminal(panel, exits, signal)
  }

  return async function show() {
    try {
      const terminal = await (running ??= start())
      // By now someone may have closed it again.
      if (panel.checkVisibility()) terminal.focus()
    } catch (error) {
      running = undefined
      if (signal.aborted) return
      console.warn('The terminal failed to start:', error)
      note('The terminal didn’t download. Reload the page to try again.')
    }
  }
}
