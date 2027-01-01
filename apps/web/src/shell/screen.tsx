import '@wterm/dom/src/terminal.css'
import type { WTerm } from '@wterm/dom'
import { Terminal } from '@wterm/react'
import { type MouseEvent, useRef } from 'react'

import { getSettings, setSetting } from '@/lib/settings'
import { emit } from '@/lib/signals'

import { commandIn } from './ansi'
import { lineOf, reveal } from './reveal'
import { openSession, type Session } from './session'

/** Between the keys of a command that types itself. */
const KEYSTROKE = 55
/** Between two files that are deleted. */
const ERASING = 32
/** How long a window has to hold still before it counts as resized. */
const SETTLED = 200
const WELCOME = 'help'

interface ScreenProps {
  /** Folds the terminal away. `uncover` only does so where it hides the page. */
  onExit: () => void
  uncover: () => void
  onTitle: (title: string) => void
  onReady: (terminal: WTerm) => void
}

const about = () =>
  [
    ['Host', location.host],
    ['Shell', 'just-bash'],
    ['Terminal', 'wterm'],
    [
      'Display',
      `${window.screen.width}x${window.screen.height} @${devicePixelRatio}x`
    ],
    ['Color', matchMedia('(dynamic-range: high)').matches ? 'HDR' : 'SDR'],
    ['Graphics', 'gpu' in document.documentElement.dataset ? 'WebGPU' : 'SVG'],
    ['Humans', '1, in the loop']
  ] as const

/** The terminal. It is a large download, so the dock asks for it when opened. */
export default function Screen({
  onExit,
  uncover,
  onTitle,
  onReady
}: ScreenProps) {
  const session = useRef<Session>(undefined)
  const screen = useRef<WTerm>(undefined)
  const finish = useRef(() => {})
  /** How wide the screen was for `help`, as long as there is nothing else. */
  const welcomed = useRef(0)
  const settling = useRef<ReturnType<typeof setTimeout>>(undefined)

  async function start(terminal: WTerm) {
    screen.current = terminal
    onReady(terminal)
    let answer: { line: number; failed: boolean } | undefined
    let frame = 0

    session.current = await openSession({
      write(data) {
        terminal.write(data)
        if (!answer) return
        // After the last write, and in the same frame that shows it.
        const { line, failed } = answer
        cancelAnimationFrame(frame)
        frame = requestAnimationFrame(() => {
          answer = undefined
          if (getSettings().motion)
            finish.current = reveal(terminal, line, failed)
        })
      },
      onAnswer(failed) {
        answer = { line: lineOf(terminal), failed }
        emit('pulse', { color: failed ? 'red' : 'white' })
      },
      onPrompt: (folder) => onTitle(folder),
      exit: onExit,
      columns: () => terminal.cols,
      about,
      open(href) {
        if (href.startsWith('mailto:')) location.assign(href)
        else window.open(href, '_blank', 'noopener')
      },
      go(section) {
        uncover()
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
        uncover()
        window.scrollTo({ top: 0 })
        emit('replay')
      },
      erase() {
        finish.current()
        emit('erase')
      },
      pace: () => (getSettings().motion ? ERASING : 0)
    })
    await type(WELCOME)
    welcomed.current = terminal.cols
  }

  function type(command: string) {
    welcomed.current = 0
    return session.current?.type(command, getSettings().motion ? KEYSTROKE : 0)
  }

  /** Boxes break when the lines get shorter, as when someone folds a phone. */
  function resize(columns: number) {
    follow()
    clearTimeout(settling.current)
    if (!welcomed.current || columns === welcomed.current) return
    settling.current = setTimeout(() => {
      if (!welcomed.current) return
      welcomed.current = columns
      void session.current?.redraw(WELCOME)
    }, SETTLED)
  }

  /**
   * Safari moves the page to make room for the field that gets the focus, so
   * the field waits above the screen until the keyboard is on its way.
   */
  function focusInPlace(event: MouseEvent) {
    const terminal = screen.current
    const field = terminal?.element.querySelector('textarea')
    if (!terminal || !field || field === document.activeElement) return
    event.stopPropagation()
    field.style.translate = '0 -2000px'
    terminal.focus()
    requestAnimationFrame(() => {
      field.style.translate = ''
    })
  }

  /** Keeps the prompt in sight when a keyboard takes half of the screen. */
  function follow() {
    const element = screen.current?.element
    if (!element?.contains(document.activeElement)) return
    // The terminal draws its new size in this frame too, just before this.
    requestAnimationFrame(() => {
      element.scrollTop = element.scrollHeight
    })
  }

  /** Links work with a plain click, and don't bring up a keyboard. */
  function click(event: MouseEvent) {
    const { target } = event
    const link =
      target instanceof Element &&
      target.closest<HTMLAnchorElement>('a.term-link')
    if (!link) {
      if (event.type === 'click' && matchMedia('(pointer: coarse)').matches)
        focusInPlace(event)
      return
    }
    event.stopPropagation()
    event.preventDefault()
    if (event.type !== 'click') return
    const command = commandIn(link.href)
    if (command) void type(command)
    else window.open(link.href, '_blank', 'noopener')
  }

  return (
    <div className="contents" onClickCapture={click} onMouseDownCapture={click}>
      <Terminal
        className="screen"
        aria-label="Terminal"
        autoResize
        announceOutput
        webmcp={{
          name: 'shell',
          description: 'A shell with the files of this site'
        }}
        onReady={(terminal) => void start(terminal)}
        onResize={resize}
        onData={(data) => {
          welcomed.current = 0
          finish.current()
          emit('key')
          void session.current?.send(data)
        }}
      />
    </div>
  )
}
