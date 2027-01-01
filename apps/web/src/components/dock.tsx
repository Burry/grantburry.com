import {
  PauseIcon,
  PlayIcon,
  SunIcon,
  TerminalWindowIcon,
  XIcon
} from '@phosphor-icons/react'
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger
} from '@ui-sdk/react/collapsible'
import { Toggle } from '@ui-sdk/react/toggle'
import type { WTerm } from '@wterm/dom'
import {
  lazy,
  Suspense,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState
} from 'react'
import { flushSync } from 'react-dom'

import { useMedia } from '@/lib/media'
import { getSettings, setSetting, useSettings } from '@/lib/settings'
import { emit } from '@/lib/signals'
import { avoidKeyboard } from '@/lib/viewport'

const PAGES = [
  ['#work', 'Work'],
  ['#stack', 'Stack'],
  ['#projects', 'Projects'],
  ['#links', 'Links']
] as const

/** Where the terminal takes the whole screen. The `full` variant in CSS is the same. */
const FULL = '(pointer: coarse) or (width < 48rem) or (height < 30rem)'

const note = 'text-muted-foreground p-5 text-sm'

// A shell is several times the size of the rest of the page.
const load = () => import('@/shell/screen')
const Screen = lazy(() =>
  load().catch(() => ({
    default: () => (
      <p className={note}>
        The terminal didn’t download. Reload the page to try again.
      </p>
    )
  }))
)

/** Grows the box from where it was to where it is, or shrinks it. */
function morph(
  from: DOMRect,
  dock: HTMLElement,
  parts: { frame: HTMLElement; content: HTMLElement }
) {
  const to = dock.getBoundingClientRect()
  const inset = [
    from.top - to.top,
    to.right - from.right,
    to.bottom - from.bottom,
    from.left - to.left
  ]
    .map((gap) => `${gap}px`)
    .join(' ')
  const timing = { duration: 380, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }
  parts.content.animate(
    [{ clipPath: `inset(${inset})` }, { clipPath: 'inset(0)' }],
    timing
  )
  return parts.frame.animate([{ inset }, { inset: '0px' }], timing)
}

/** Takes the page out of the way while nothing of it can be seen. */
function cover(dock: HTMLElement) {
  const root = document.documentElement
  const others = Array.from(dock.parentElement?.children ?? []).filter(
    (child) => child !== dock && child instanceof HTMLElement
  ) as HTMLElement[]
  root.dataset.covered = ''
  for (const other of others) other.inert = true
  return () => {
    delete root.dataset.covered
    for (const other of others) other.inert = false
    emit('uncover')
  }
}

const button =
  'text-muted-foreground flex h-14 min-w-14 shrink-0 items-center justify-center gap-3 hover:bg-white hover:text-black [&_svg]:size-5'
const toggle = `${button} border-l data-pressed:text-white data-pressed:hover:text-black`

/** The box in the corner: navigation, display settings, and the terminal. */
export function Dock({ home = '' }: { home?: string }) {
  const { motion, hdr } = useSettings()
  const full = useMedia(FULL)
  const [open, setOpen] = useState(false)
  const [asked, setAsked] = useState(false)
  const [folder, setFolder] = useState('~')
  const dock = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLSpanElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const terminal = useRef<WTerm>(undefined)
  const from = useRef<DOMRect>(undefined)

  function toggleTo(next: boolean) {
    from.current = dock.current?.getBoundingClientRect()
    // What follows may scroll the page or focus what was hidden.
    flushSync(() => {
      setOpen(next)
      setAsked(true)
    })
    if (next) focus()
    else trigger.current?.focus({ preventScroll: true })
  }

  /** On a phone this would bring up the keyboard, over the answer to `help`. */
  function focus() {
    const element = terminal.current?.element
    if (!element) return
    // What is hidden forgets how far it was scrolled.
    element.scrollTop = element.scrollHeight
    if (!matchMedia('(pointer: coarse)').matches) terminal.current?.focus()
  }

  useLayoutEffect(() => {
    const parts = { frame: frame.current, content: content.current }
    if (!dock.current || !parts.frame || !parts.content) return
    document.documentElement.dataset.terminal = open ? 'on' : 'off'
    if (!from.current || !getSettings().motion) return
    morph(from.current, dock.current, {
      frame: parts.frame,
      content: parts.content
    })
  }, [open])

  useLayoutEffect(() => {
    const element = dock.current
    if (!element || !open || !full) return
    const stop = avoidKeyboard(element)
    let uncover: (() => void) | undefined
    let left = false
    const hide = () => {
      if (!left) uncover = cover(element)
    }
    const growing = frame.current?.getAnimations()[0]
    if (growing) growing.finished.then(hide, () => {})
    else hide()
    return () => {
      left = true
      stop?.()
      uncover?.()
    }
  }, [open, full])

  const shortcut = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== 'k' || !(event.metaKey || event.ctrlKey)) return
    // Inside the terminal, Ctrl+K erases the rest of the line.
    if (open && !event.metaKey) return
    event.preventDefault()
    event.stopPropagation()
    toggleTo(!open)
  })
  useEffect(() => {
    const events = new AbortController()
    const { signal } = events
    addEventListener('keydown', shortcut, { capture: true, signal })
    return () => events.abort()
  }, [])

  return (
    <Collapsible
      ref={dock}
      open={open}
      onOpenChange={toggleTo}
      className="dock print:hidden"
    >
      <span ref={frame} aria-hidden="true" className="dock-frame frosted" />
      <div ref={content} className="dock-content">
        <div className="dock-bar flex">
          <p className="dock-title text-muted-foreground min-w-0 grow items-center truncate text-sm">
            guest@burry {folder}
          </p>
          <CollapsibleTrigger
            ref={trigger}
            aria-label="Terminal"
            aria-keyshortcuts="Meta+K Control+K"
            title={open ? 'Close the terminal' : 'Open the terminal (⌘K)'}
            onPointerEnter={() => void load()}
            onFocus={() => void load()}
            className={`${button} text-sm md:px-5`}
          >
            {open ? <XIcon /> : <TerminalWindowIcon />}
            <span className="hidden md:inline">Terminal</span>
          </CollapsibleTrigger>
          <nav aria-label="Main" className="dock-pages">
            <ul className="flex h-14">
              {PAGES.map(([href, label]) => (
                <li key={href} className="border-l">
                  <a
                    href={home + href}
                    className="text-muted-foreground grid h-full place-items-center px-5 text-sm hover:bg-white hover:text-black"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <Toggle
            aria-label="HDR"
            title="HDR"
            pressed={hdr}
            onPressedChange={(value) => setSetting('hdr', value)}
            className={`${toggle} hidden [@media(dynamic-range:high)]:flex`}
          >
            <SunIcon weight={hdr ? 'fill' : 'regular'} />
          </Toggle>
          <Toggle
            aria-label="Motion"
            title="Motion"
            pressed={motion}
            onPressedChange={(value) => setSetting('motion', value)}
            className={toggle}
          >
            {motion ? <PauseIcon weight="fill" /> : <PlayIcon weight="fill" />}
          </Toggle>
        </div>
        <CollapsiblePanel keepMounted className="dock-panel">
          {asked && (
            <Suspense fallback={<p className={note}>Starting the shell…</p>}>
              <Screen
                onExit={() => toggleTo(false)}
                uncover={() => matchMedia(FULL).matches && toggleTo(false)}
                onTitle={setFolder}
                onReady={(ready) => {
                  terminal.current = ready
                  // It takes the focus as it starts. If it kept that on a phone,
                  // the first tap would no longer bring up the keyboard.
                  ready.element.querySelector('textarea')?.blur()
                  // By now someone may have closed it again.
                  if (document.documentElement.dataset.terminal === 'on') {
                    focus()
                  }
                }}
              />
            </Suspense>
          )}
        </CollapsiblePanel>
      </div>
    </Collapsible>
  )
}
