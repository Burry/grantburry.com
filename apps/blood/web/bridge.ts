import { getSettings, onSettings, setSetting } from '@/lib/settings'
import { emit, on } from '@/lib/signals'

/** Sends text back to the island that spoke. */
type Reply = (text: string) => void
type Said = [data: Uint8Array, reply: Reply]

declare global {
  interface Window {
    /** What the islands said before this listened. */
    __said?: Said[]
    /** blood-web has these for audio and canvases, and no others. */
    __bw_caps: Record<string, unknown>
  }
}

const islands = new Map<string, Reply>()
const decoder = new TextDecoder()

/** Tells an island something, if it is there. */
export const tell = (island: string, text: string) =>
  islands.get(island)?.(text)

interface Terminal {
  load: () => void
  toggle: (open: boolean) => void
}

/**
 * Connects the islands to what stays in JavaScript. The framework has no way
 * to call it, except for the adapter that is meant for sound. That one takes
 * bytes, and answers with text, which is enough.
 */
export function listen(terminal: Terminal, light: () => void) {
  const hear = (...[data, reply]: Said) => {
    const text = decoder.decode(data)
    const [name = '', value] = text.split(' ')
    if (name === 'dock' || name === 'light') {
      islands.set(name, reply)
      if (name === 'light') light()
    } else if (name === 'motion') setSetting('motion', value === 'on')
    else if (name === 'terminal') terminal.toggle(value === 'on')
    else if (name === 'load') terminal.load()
    else if (name === 'uncover') emit('uncover')
    else if (name === 'copy') void copy(reply)
  }
  window.__bw_caps.audio = hear
  for (const said of window.__said?.splice(0) ?? []) hear(...said)
  onSettings(() =>
    tell('dock', getSettings().motion ? 'motion on' : 'motion off')
  )
  on('replay', () => tell('light', 'play'))
}

async function copy(reply: Reply) {
  const key = document.getElementById('pgp-key')?.textContent ?? ''
  try {
    await navigator.clipboard.writeText(`${key}\n`)
    emit('pulse', { color: 'white' })
    reply('copied')
  } catch {
    emit('pulse', { color: 'red' })
    reply('failed')
  }
}
