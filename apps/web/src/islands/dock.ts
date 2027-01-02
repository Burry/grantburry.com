import { all, type Island, need, onEnd } from '@/lib/island'
import { wasOpen } from '@/lib/load'
import { EASE_OUT, FULL } from '@/lib/media'
import { moves } from '@/lib/motion'
import { uncover } from '@/lib/signals'
import { avoidKeyboard } from '@/lib/viewport'

import { lazyTerminal, preload } from './terminal'

/** Grows the box from where it was to where it is, or shrinks it. */
function morph(dock: HTMLElement, from: DOMRect) {
  const to = dock.getBoundingClientRect()
  const inset = [
    from.top - to.top,
    to.right - from.right,
    to.bottom - from.bottom,
    from.left - to.left
  ]
    .map((gap) => `${gap}px`)
    .join(' ')
  const timing = { duration: 380, easing: EASE_OUT }
  need(dock, '.dock-content').animate(
    { clipPath: [`inset(${inset})`, 'inset(0)'] },
    timing
  )
  return need(dock, '.dock-frame').animate({ inset: [inset, '0px'] }, timing)
}

/** Takes the page out of the way while nothing of it can be seen. */
function cover(signal: AbortSignal) {
  const root = document.documentElement
  const others = all(document, '#root > :not(.dock)')
  const set = (covered: boolean) => {
    root.toggleAttribute('data-covered', covered)
    for (const other of others) other.inert = covered
  }
  set(true)
  onEnd(signal, () => {
    set(false)
    uncover.emit()
  })
}

/** The terminal, which grows out of the box in the corner. */
export const dock: Island = (box, signal) => {
  const trigger = need(box, '[aria-controls="terminal"]')
  const folder = need(box, '[data-folder]')
  const full = matchMedia(FULL)
  let open = false
  let growing: Animation | undefined
  /** Ends what is only there while the terminal fills the screen. */
  let filling = new AbortController()

  async function fill() {
    filling.abort()
    if (!open || !full.matches) return
    filling = new AbortController()
    const { signal: filled } = filling
    avoidKeyboard(box, filled)
    try {
      await growing?.finished
      if (!filled.aborted) cover(filled)
    } catch {
      // It was closed before it got there.
    }
  }

  function update() {
    document.documentElement.toggleAttribute('data-terminal', open)
    trigger.setAttribute('aria-expanded', String(open))
    trigger.title = open ? 'Close the terminal' : 'Open the terminal (⌘K)'
  }

  function toggle() {
    const from = box.getBoundingClientRect()
    open = !open
    update()
    growing = moves() ? morph(box, from) : undefined
    void fill()
    if (open) void show()
    else trigger.focus({ preventScroll: true })
  }

  const ready = lazyTerminal(
    need(box, '#terminal'),
    {
      exit: () => open && toggle(),
      uncover: () => open && full.matches && toggle(),
      title: (name) => {
        folder.textContent = `guest@burry ${name}`
      }
    },
    signal
  )
  async function show() {
    const terminal = await ready()
    if (open) terminal?.focus()
  }

  trigger.addEventListener('click', toggle, { signal })
  trigger.addEventListener('pointerenter', preload, { signal })
  trigger.addEventListener('focus', preload, { signal })
  full.addEventListener('change', () => void fill(), { signal })
  window.addEventListener(
    'keydown',
    (event) => {
      const { metaKey, ctrlKey, repeat } = event
      // With Caps Lock on, it is a capital.
      if (event.key.toLowerCase() !== 'k' || !(metaKey || ctrlKey)) return
      // Inside the terminal, Ctrl+K erases the rest of the line.
      if (open && !metaKey) return
      event.preventDefault()
      event.stopPropagation()
      if (!repeat) toggle()
    },
    { capture: true, signal }
  )
  if (wasOpen()) toggle()
  onEnd(signal, () => {
    open = false
    update()
    void fill()
  })
}
