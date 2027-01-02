import { type Island, need, onEnd } from '@/lib/island'
import { wasOpen } from '@/lib/load'
import { FULL } from '@/lib/media'
import { getSettings } from '@/lib/settings'
import { emit } from '@/lib/signals'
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
  const timing = { duration: 380, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }
  need(dock, '.dock-content').animate(
    { clipPath: [`inset(${inset})`, 'inset(0)'] },
    timing
  )
  return need(dock, '.dock-frame').animate({ inset: [inset, '0px'] }, timing)
}

/** Takes the page out of the way while nothing of it can be seen. */
function cover(dock: HTMLElement, signal: AbortSignal) {
  const root = document.documentElement
  const others = Array.from(dock.parentElement?.children ?? []).filter(
    (child): child is HTMLElement =>
      child !== dock && child instanceof HTMLElement
  )
  const set = (covered: boolean) => {
    root.toggleAttribute('data-covered', covered)
    for (const other of others) other.inert = covered
  }
  set(true)
  onEnd(signal, () => {
    set(false)
    emit('uncover')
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
  let filling: AbortController | undefined

  function fill() {
    filling?.abort()
    if (!open || !full.matches) return
    filling = new AbortController()
    const { signal } = filling
    avoidKeyboard(box, signal)
    const hide = () => {
      if (!signal.aborted) cover(box, signal)
    }
    if (growing) growing.finished.then(hide, () => {})
    else hide()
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
    growing = getSettings().motion ? morph(box, from) : undefined
    fill()
    if (open) void show()
    else trigger.focus({ preventScroll: true })
  }

  const show = lazyTerminal(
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

  trigger.addEventListener('click', toggle, { signal })
  trigger.addEventListener('pointerenter', preload, { signal })
  trigger.addEventListener('focus', preload, { signal })
  full.addEventListener('change', fill, { signal })
  window.addEventListener(
    'keydown',
    (event) => {
      if (event.key !== 'k' || !(event.metaKey || event.ctrlKey)) return
      // Inside the terminal, Ctrl+K erases the rest of the line.
      if (open && !event.metaKey) return
      event.preventDefault()
      event.stopPropagation()
      toggle()
    },
    { capture: true, signal }
  )
  if (wasOpen()) toggle()
  onEnd(signal, () => {
    open = false
    update()
    fill()
  })
}
