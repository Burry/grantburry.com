import { getSettings, onSettings, setSetting } from '@/lib/settings'
import { emit } from '@/lib/signals'
import { mountPile } from '@/pile/mount'
import { playFallback } from '@/wordmark/fallback'

/**
 * The five islands of `page/` once more, without Blood and without React. They
 * bring the same static page to life, which shows how much of a difference is
 * due to the language, and how much to the page being static.
 */

const root = document.documentElement
const one = <T extends Element = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)
const all = <T extends Element = HTMLElement>(selector: string) =>
  Array.from(document.querySelectorAll<T>(selector))
const icon = (button: Element, name: string) =>
  button.querySelector('use')?.setAttribute('href', `#icon-${name}`)
const LINE = 0.4
const FULL = '(pointer: coarse) or (width < 48rem) or (height < 30rem)'

// ── The stack ────────────────────────────────────────────────────────────────

const BAR =
  'flex h-full shrink-0 items-center gap-3 px-(--pad) transition-colors hover:bg-white hover:text-black focus-visible:bg-white focus-visible:text-black'
const symbol = (name: string) =>
  `<svg aria-hidden="true" class="size-4"><use href="#icon-${name}"/></svg>`
const CONTROLS = `<div hidden class="pointer-events-auto absolute inset-x-0 bottom-0 flex h-14 border-t bg-black text-sm">
<button type="button" aria-label="Back to the stack" class="${BAR}">${symbol('back')}Back</button>
<button type="button" aria-label="Previous tool" class="${BAR} ml-auto border-l">${symbol('left')}</button>
<button type="button" aria-label="Next tool" class="${BAR} border-l">${symbol('right')}</button></div>`

export function stack() {
  const pile = one('#pile')
  const canvas = one<HTMLCanvasElement>('#pile-sides')
  const group = one('#pile [role=group]')
  if (!pile || !canvas || !group) return
  const blocks = all<HTMLButtonElement>('.block-face')
  for (const block of blocks) {
    const name = block.ariaLabel ?? ''
    block.dataset.block = name
    // The same as `content.slug`.
    const slug = name.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-')
    const seat = document.getElementById(`seat-${slug.replace(/-$/, '')}`)
    if (seat) seat.dataset.seat = name
  }
  const names = blocks.map((block) => block.dataset.block ?? '')
  const details = all('.pile-detail').map((element) => ({
    element,
    seats: Array.from(
      element.querySelectorAll<HTMLElement>('[data-seat]'),
      (seat) => seat.dataset.seat ?? ''
    )
  }))
  const physics = mountPile(pile, canvas)
  group.insertAdjacentHTML('beforeend', CONTROLS)
  const controls = group.lastElementChild as HTMLElement
  let open: string | undefined
  let related: string[] = []

  const focus = (block?: HTMLElement) => {
    for (const other of blocks) other.tabIndex = other === block ? 0 : -1
    block?.focus({ preventScroll: true })
  }
  const show = (name?: string) => {
    open = name
    related = []
    for (const { element, seats } of details) {
      const here = name !== undefined && seats.includes(name)
      element.toggleAttribute('data-open', here)
      if (here) related = seats
    }
    for (const block of blocks) {
      const pressed = block.dataset.block === name
      block.ariaPressed = String(pressed)
      block.toggleAttribute('data-pressed', pressed)
    }
    pile.toggleAttribute('data-picked', !!name)
    group.classList.toggle('blocks-held', !!name)
    controls.hidden = !name
    physics.hold(related)
  }
  const close = () => {
    focus(blocks.find((block) => block.dataset.block === open))
    show()
  }
  const turn = (by: number) => {
    let next = names.indexOf(open ?? '')
    // A diagram counts as one.
    do next = (next + by + names.length) % names.length
    while (related.includes(names[next] ?? ''))
    show(names[next])
  }
  group.addEventListener('click', ({ target }) => {
    const button = target instanceof Element && target.closest('button')
    if (!button) return
    const { block } = button.dataset
    if (block) {
      focus(button)
      show(block === open ? undefined : block)
    } else if (button.ariaLabel === 'Next tool') turn(1)
    else if (button.ariaLabel === 'Previous tool') turn(-1)
    else close()
  })
  pile.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && open) return close()
    const at = blocks.indexOf(document.activeElement as HTMLButtonElement)
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[
      event.key
    ]
    if (at < 0 || !by) return
    event.preventDefault()
    const next = blocks[(at + by + blocks.length) % blocks.length]
    focus(next)
    if (open) show(next?.dataset.block)
  })
}

// ── The dock ─────────────────────────────────────────────────────────────────

export function dock(terminal: {
  load: () => void
  toggle: (open: boolean) => void
}) {
  const box = one('#dock')
  const trigger = one<HTMLButtonElement>('button[aria-label=Terminal]')
  const motion = one<HTMLButtonElement>('button[aria-label=Motion]')
  const choose = one<HTMLButtonElement>('.dock-sections')
  const menu = one('[role=menu]')
  const title = one('.dock-title')
  if (!box || !trigger || !motion || !choose || !menu || !title) return
  const full = matchMedia(FULL)
  const items = Array.from(menu.querySelectorAll('a'))
  const others = Array.from(box.parentElement?.children ?? []).filter(
    (child): child is HTMLElement =>
      child !== box && child instanceof HTMLElement
  )
  let open = false
  let covered = false

  const cover = (on: boolean) => {
    if (covered === on) return
    covered = on
    root.toggleAttribute('data-covered', on)
    for (const other of others) other.inert = on
    if (!on) emit('uncover')
  }
  const toggle = () => {
    const from = box.getBoundingClientRect()
    open = !open
    if (!open) cover(false)
    root.dataset.terminal = open ? 'on' : 'off'
    trigger.ariaExpanded = String(open)
    trigger.title = open ? 'Close the terminal' : 'Open the terminal (⌘K)'
    icon(trigger, open ? 'close' : 'terminal')
    terminal.toggle(open)
    if (!open) trigger.focus({ preventScroll: true })
    const settle = () => open && full.matches && cover(true)
    if (!getSettings().motion) return settle()
    const to = box.getBoundingClientRect()
    const gaps = [
      from.top - to.top,
      to.right - from.right,
      to.bottom - from.bottom,
      from.left - to.left
    ]
    box.style.setProperty('--from', gaps.map((gap) => `${gap}px`).join(' '))
    box.dataset.grow = open ? 'up' : 'down'
    setTimeout(settle, 400)
  }
  trigger.addEventListener('click', toggle)
  trigger.addEventListener('pointerenter', terminal.load)
  trigger.addEventListener('focus', terminal.load)
  full.addEventListener('change', () => {
    if (!open) return
    cover(full.matches)
    terminal.toggle(true)
  })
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
    { capture: true }
  )

  const update = () => {
    const { motion: on } = getSettings()
    motion.ariaPressed = String(on)
    motion.toggleAttribute('data-pressed', on)
    icon(motion, on ? 'pause' : 'play')
  }
  motion.addEventListener('click', () =>
    setSetting('motion', !getSettings().motion)
  )
  onSettings(update)
  update()

  menu.addEventListener('toggle', () => {
    const shown = menu.matches(':popover-open')
    choose.ariaExpanded = String(shown)
    choose.classList.toggle('bg-white', shown)
    choose.classList.toggle('text-black', shown)
    icon(choose, shown ? 'down' : 'up')
    if (shown) (items.find((item) => item.ariaCurrent) ?? items[0])?.focus()
  })
  menu.addEventListener('click', () => menu.hidePopover())
  menu.addEventListener('keydown', (event) => {
    const at = items.indexOf(document.activeElement as HTMLAnchorElement)
    const next = {
      ArrowDown: at + 1,
      ArrowUp: at - 1 + items.length,
      Home: 0,
      End: items.length - 1
    }[event.key]
    if (next === undefined) return
    event.preventDefault()
    items[next % items.length]?.focus()
  })

  const sections = all('main > section[id]')
  const find = () => {
    const line = root.clientHeight * LINE
    const here = sections.findLast(
      (section) => section.getBoundingClientRect().top <= line
    )?.id
    for (const link of [...items, ...all<HTMLAnchorElement>('.dock-pages a')]) {
      const current = link.hash === `#${here ?? 'top'}`
      link.ariaCurrent = current ? 'location' : null
      if (current && items.includes(link))
        choose.querySelector('span')?.lastChild?.replaceWith(link.text)
    }
  }
  const observer = new IntersectionObserver(find, {
    rootMargin: `0px 0px -${(1 - LINE) * 100}% 0px`
  })
  for (const section of sections) observer.observe(section)

  return {
    close: () => open && toggle(),
    uncover: () => open && full.matches && toggle(),
    title: (folder: string) => (title.textContent = `guest@burry ${folder}`)
  }
}

// ── The smaller ones ─────────────────────────────────────────────────────────

export function copy() {
  const button = all('#key button')[0]
  const status = button?.nextElementSibling
  let reset: ReturnType<typeof setTimeout> | undefined
  button?.addEventListener('click', () => {
    const say = (label: string, aloud: string, color: 'red' | 'white') => {
      button.textContent = label
      if (status) status.textContent = aloud
      emit('pulse', { color })
      clearTimeout(reset)
      reset = setTimeout(() => {
        button.textContent = 'Copy key'
        if (status) status.textContent = ''
      }, 2500)
    }
    navigator.clipboard.writeText(`${one('#pgp-key')?.textContent}\n`).then(
      () => say('Copied', 'Key copied', 'white'),
      () => say('Copy failed', 'The browser refused clipboard access', 'red')
    )
  })
}

export function unfold() {
  const button = one('button[aria-controls=slide]')
  const slide = one('#slide')
  button?.addEventListener('click', () => {
    const open = button.ariaExpanded !== 'true'
    button.ariaExpanded = String(open)
    slide?.toggleAttribute('data-open', open)
    slide?.toggleAttribute('inert', !open)
  })
}

/** What stands in for the scene, and tells the blocks of light where they are. */
export function light() {
  let scene = false
  const blocks = all('.slab, .trophy')
  const measure = () => {
    const middle = root.clientWidth / 2
    const boxes = blocks.map((block) => block.getBoundingClientRect())
    blocks.forEach(({ style }, index) => {
      const box = boxes[index]
      if (!box) return
      style.setProperty('--x', `${middle - box.left}px`)
      // The corridor is as tall as 100vh, whatever Safari's controls do.
      style.setProperty('--y', `calc(50vh - ${box.top + scrollY}px)`)
      style.setProperty('--width', `${box.width}px`)
    })
    for (const group of all('[data-slabs], #awards ul'))
      group.dataset.measured = ''
  }
  new ResizeObserver(measure).observe(root)
  const place = () => {
    if (!scene)
      root.dataset.docked = scrollY > innerHeight * 0.62 ? 'yes' : 'no'
  }
  place()
  addEventListener('scroll', place, { passive: true })
  // What the fallback looks for. `wordmark/letters.ts` has them in this order.
  const play = () => playFallback(new AbortController().signal)
  return { scene: () => (scene = true), play }
}
