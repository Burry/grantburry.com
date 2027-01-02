import '@wterm/dom/src/terminal.css'
import { WTerm } from '@wterm/dom'

import { onEnd } from '@/lib/island'
import { touches } from '@/lib/media'
import { getSettings, setSetting } from '@/lib/settings'
import { emit } from '@/lib/signals'

import { commandIn } from './ansi'
import { lineOf, reveal } from './reveal'
import { openSession, type Session } from './session'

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
    ['Color', matchMedia('(dynamic-range: high)').matches ? 'HDR' : 'SDR'],
    ['Graphics', 'gpu' in document.documentElement.dataset ? 'WebGPU' : 'SVG'],
    ['Humans', '1, in the loop']
  ] as const

const open = (href: string) => window.open(href, '_blank', 'noopener')

/** Starts the terminal in an element, and runs the first command in it. */
export async function startTerminal(
  panel: HTMLElement,
  exits: Exits,
  signal: AbortSignal
): Promise<Terminal> {
  let session: Session | undefined
  let finish = () => {}
  /** How wide the screen was for `help`, as long as there is nothing else. */
  let welcomed = 0
  let settling: ReturnType<typeof setTimeout> | undefined
  let answer: { line: number; failed: boolean } | undefined
  let frame = 0

  const element = document.createElement('div')
  element.className = 'wterm screen'
  element.setAttribute('role', 'group')
  element.setAttribute('aria-label', 'Terminal')
  element.setAttribute('aria-roledescription', 'terminal')
  panel.replaceChildren(element)

  const type = (command: string) => {
    welcomed = 0
    return session?.type(command, getSettings().motion ? KEYSTROKE : 0)
  }

  /** Keeps the prompt in sight when a keyboard takes half of the screen. */
  function follow() {
    if (!element.contains(document.activeElement)) return
    // The terminal draws its new size in this frame too, just before this.
    requestAnimationFrame(() => {
      element.scrollTop = element.scrollHeight
    })
  }

  const terminal = new WTerm(element, {
    autoResize: true,
    announceOutput: true,
    webmcp: {
      name: 'shell',
      description: 'A shell with the files of this site'
    },
    onData(data) {
      welcomed = 0
      finish()
      emit('key')
      void session?.send(data)
    },
    /** Boxes break when the lines get shorter, as when someone folds a phone. */
    onResize(columns) {
      follow()
      clearTimeout(settling)
      if (!welcomed || columns === welcomed) return
      settling = setTimeout(() => {
        if (!welcomed) return
        welcomed = columns
        void session?.redraw(WELCOME)
      }, SETTLED)
    }
  })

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
    const { target } = event
    const link =
      target instanceof Element &&
      target.closest<HTMLAnchorElement>('a.term-link')
    if (!link) {
      if (event.type === 'click' && touches()) focusInPlace(event)
      return
    }
    event.stopPropagation()
    event.preventDefault()
    if (event.type !== 'click') return
    const command = commandIn(link.href)
    if (command) void type(command)
    else open(link.href)
  }
  panel.addEventListener('click', click, { capture: true, signal })
  panel.addEventListener('mousedown', click, { capture: true, signal })
  onEnd(signal, () => {
    clearTimeout(settling)
    cancelAnimationFrame(frame)
    terminal.destroy()
    panel.replaceChildren()
  })

  await terminal.init()
  // With the focus it takes here, a tap would no longer bring up a keyboard.
  element.querySelector('textarea')?.blur()

  async function begin() {
    session = await openSession({
      write(data) {
        terminal.write(data)
        if (!answer) return
        // After the last write, and in the same frame that shows it.
        const { line, failed } = answer
        cancelAnimationFrame(frame)
        frame = requestAnimationFrame(() => {
          answer = undefined
          if (getSettings().motion) finish = reveal(terminal, line, failed)
        })
      },
      onAnswer(failed) {
        answer = { line: lineOf(terminal), failed }
        emit('pulse', { color: failed ? 'red' : 'white' })
      },
      onPrompt: exits.title,
      exit: exits.exit,
      columns: () => terminal.cols,
      about,
      open(href) {
        if (href.startsWith('mailto:')) location.assign(href)
        else open(href)
      },
      go(section) {
        exits.uncover()
        document.getElementById(section)?.scrollIntoView()
      },
      copy: (text) =>
        navigator.clipboard.writeText(text).then(
          () => true,
          () => false
        ),
      setting(name, value = !getSettings()[name]) {
        setSetting(name, value)
        return value
      },
      replay() {
        exits.uncover()
        scrollTo({ top: 0 })
        emit('replay')
      },
      erase() {
        finish()
        emit('erase')
      },
      pace: () => (getSettings().motion ? ERASING : 0)
    })
    await type(WELCOME)
    welcomed = terminal.cols
  }
  void begin()

  return {
    // A phone would bring up its keyboard, over the answer to `help`.
    focus() {
      // What is hidden forgets how far it was scrolled.
      element.scrollTop = element.scrollHeight
      if (!touches()) terminal.focus()
    }
  }
}
