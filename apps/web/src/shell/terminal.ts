import '@wterm/dom/src/terminal.css'
import { WTerm } from '@wterm/dom'

import { hit, onEnd } from '@/lib/island'
import { BRIGHT, touches } from '@/lib/media'
import { moves, setMotion } from '@/lib/motion'
import { erase, keystroke, pulse, replay } from '@/lib/signals'

import { commandIn } from './ansi'
import { lineOf, reveal } from './reveal'
import { openSession } from './session'

/** Between the keys of a command that types itself. */
const KEYSTROKE = 55
const ERASING = 32
/** How long a window has to hold still before it counts as resized. */
const SETTLED = 200
const WELCOME = 'help'

export interface Exits {
  /** Folds the terminal away. `uncover` only does so where it hides the page. */
  exit: () => void
  uncover: () => void
  title: (folder: string) => void
}

export interface Terminal {
  focus: () => void
}

const about = () =>
  [
    ['Host', location.host],
    ['Shell', 'just-bash'],
    ['Terminal', 'wterm'],
    ['Display', `${screen.width}x${screen.height} @${devicePixelRatio}x`],
    ['Color', matchMedia(BRIGHT).matches ? 'HDR' : 'SDR'],
    ['Graphics', 'gpu' in document.documentElement.dataset ? 'WebGPU' : 'SVG'],
    ['Humans', '1, in the loop']
  ] as const

function open(href: string) {
  if (href.startsWith('mailto:')) location.assign(href)
  else window.open(href, '_blank', 'noopener')
}

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

function createScreen() {
  const element = document.createElement('div')
  element.className = 'wterm screen'
  element.role = 'group'
  element.ariaLabel = 'Terminal'
  element.setAttribute('aria-roledescription', 'terminal')
  return element
}

/** Starts the terminal in an element, and runs the first command in it. */
export async function startTerminal(
  panel: HTMLElement,
  exits: Exits,
  signal: AbortSignal
): Promise<Terminal> {
  const element = createScreen()
  panel.replaceChildren(element)
  const terminal = new WTerm(element, {
    autoResize: true,
    announceOutput: true,
    webmcp: {
      name: 'shell',
      description: 'A shell with the files of this site'
    }
  })
  let finish = () => {}
  let answer: { line: number; failed: boolean } | undefined
  let frame = 0
  let settling: ReturnType<typeof setTimeout> | undefined
  /** How wide the screen was for `help`, as long as there is nothing else. */
  let welcomed = 0

  onEnd(signal, () => {
    clearTimeout(settling)
    cancelAnimationFrame(frame)
    terminal.destroy()
    panel.replaceChildren()
  })

  /** Draws the last answer after its last write, in the frame that shows it. */
  function write(data: string) {
    terminal.write(data)
    if (!answer) return
    const { line, failed } = answer
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() => {
      answer = undefined
      if (moves()) finish = reveal(terminal, line, failed)
    })
  }

  await terminal.init()
  // With the focus it takes here, a tap would no longer bring up a keyboard.
  element.querySelector('textarea')?.blur()

  const session = await openSession({
    write,
    about,
    copy,
    open,
    columns: () => terminal.cols,
    exit: exits.exit,
    onPrompt: exits.title,
    onAnswer(failed) {
      answer = { line: lineOf(terminal), failed }
      pulse.emit(failed ? 'red' : 'white')
    },
    go(section) {
      exits.uncover()
      document.querySelector(`#${section}`)?.scrollIntoView()
    },
    motion(on = !moves()) {
      setMotion(on)
      return on
    },
    replay() {
      exits.uncover()
      scrollTo({ top: 0 })
      replay.emit()
    },
    erase() {
      finish()
      erase.emit()
    },
    pace: () => (moves() ? ERASING : 0)
  })
  signal.throwIfAborted()

  function type(command: string) {
    welcomed = 0
    void session.type(command, moves() ? KEYSTROKE : 0)
  }

  terminal.onData = (data) => {
    welcomed = 0
    finish()
    keystroke.emit()
    void session.send(data)
  }

  terminal.onResize = (columns) => {
    // Keeps the prompt in sight when a keyboard takes half of the screen. The
    // terminal draws its new size in this frame too, just before this.
    if (element.contains(document.activeElement)) {
      requestAnimationFrame(() => {
        element.scrollTop = element.scrollHeight
      })
    }
    // Boxes break when the lines get shorter, as when someone folds a phone.
    clearTimeout(settling)
    if (!welcomed || columns === welcomed) return
    settling = setTimeout(() => {
      if (!welcomed) return
      welcomed = columns
      void session.redraw(WELCOME)
    }, SETTLED)
  }

  /**
   * Safari moves the page to make room for the field that gets the focus, so
   * the field waits above the screen until the keyboard is on its way.
   */
  function focusInPlace(event: MouseEvent) {
    const field = element.querySelector('textarea')
    if (!field || field === document.activeElement) return
    event.stopPropagation()
    field.style.translate = '0 -2000px'
    terminal.focus()
    requestAnimationFrame(() => {
      field.style.translate = ''
    })
  }

  /** Links work with a plain click, and don't bring up a keyboard. */
  function click(event: MouseEvent) {
    const clicked = event.type === 'click'
    const link = hit(event, 'a.term-link')
    if (!(link instanceof HTMLAnchorElement)) {
      if (clicked && touches()) focusInPlace(event)
      return
    }
    event.stopPropagation()
    event.preventDefault()
    if (!clicked) return
    const command = commandIn(link.href)
    if (command) type(command)
    else open(link.href)
  }
  panel.addEventListener('click', click, { capture: true, signal })
  panel.addEventListener('mousedown', click, { capture: true, signal })

  type(WELCOME)
  welcomed = terminal.cols

  return {
    // A phone would bring up its keyboard, over the answer to `help`.
    focus() {
      // What is hidden forgets how far it was scrolled.
      element.scrollTop = element.scrollHeight
      if (!touches()) terminal.focus()
    }
  }
}
