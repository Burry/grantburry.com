import { getSettings, onSettings } from '@/lib/settings'
import { on } from '@/lib/signals'
import { avoidKeyboard, holdZoom, trackReach } from '@/lib/viewport'
import { LETTERS } from '@/wordmark/letters'

import { playDemos } from '../web/demos'
import * as islands from './islands'

/** How long the intro waits for the scene, before it goes ahead without. */
const PATIENCE = 2500

const root = document.documentElement
const find = (selector: string) => document.querySelector<HTMLElement>(selector)

const corridor = find('.corridor')
if (corridor) trackReach(corridor)
holdZoom()
playDemos()

let rolling = false
const roll = () => {
  if (rolling || !getSettings().motion || !find('.numeral')) return
  rolling = true
  void import('../web/numbers').then(({ rollNumbers }) => rollNumbers())
}
roll()
onSettings(roll)

// ── The terminal ─────────────────────────────────────────────────────────────

const NOTE = 'text-muted-foreground p-5 text-sm'
const dock = find('#dock')
const panel = find('#terminal')
let running: Promise<{ focus: () => void; blur: () => void }> | undefined
let release: (() => void) | undefined

const note = (text: string) => {
  const line = document.createElement('p')
  line.className = NOTE
  line.textContent = text
  panel?.replaceChildren(line)
}

// A shell is several times the size of the rest of the page.
const load = () => import('../web/terminal')

function start(panel: HTMLElement) {
  note('Starting the shell…')
  running = load()
    .then(({ startTerminal }) =>
      startTerminal(panel, {
        exit: () => box?.close(),
        uncover: () => box?.uncover(),
        title: (folder) => box?.title(folder)
      })
    )
    .then((terminal) => {
      // It takes the focus as it starts. If it kept that on a phone, the first
      // tap would no longer bring up the keyboard.
      terminal.blur()
      return terminal
    })
  running.catch(() =>
    note('The terminal didn’t download. Reload the page to try again.')
  )
  return running
}

function toggle(open: boolean) {
  release?.()
  release = open && dock ? avoidKeyboard(dock) : undefined
  if (!open || !panel) return
  void (running ?? start(panel)).then(
    (terminal) => {
      // By now someone may have closed it again.
      if (root.dataset.terminal === 'on') terminal.focus()
    },
    () => {}
  )
}

// ── The scene ────────────────────────────────────────────────────────────────

let waiting = root.dataset.intro === 'pending'

const fallBack = () => {
  if (waiting) flat.play()
  waiting = false
}
const timer = setTimeout(fallBack, PATIENCE)

async function light() {
  const grid = document.querySelector<HTMLCanvasElement>('#grid')
  const letters = document.querySelector<HTMLCanvasElement>('#letters')
  if (!grid || !letters) return
  const force = new URLSearchParams(location.search).has('software')
  try {
    const { mountScene } = await import('@/scene/mount')
    const running = await mountScene(
      { grid, wordmark: letters },
      { settled: !waiting, force }
    )
    if (!running) return fallBack()
    waiting = false
    flat.scene()
    root.dataset.intro = 'done'
  } catch (error) {
    console.warn('The scene failed to start:', error)
    fallBack()
  } finally {
    clearTimeout(timer)
  }
}

document
  .querySelectorAll<SVGPathElement>('path[id^=letter]')
  .forEach((path, index) => {
    const letter = LETTERS[index]
    if (letter) path.dataset.letter = `${letter.word}:${letter.x}`
  })
islands.stack()
islands.copy()
islands.unfold()
const flat = islands.light()
const box = islands.dock({ load: () => void load(), toggle })
void light()
on('erase', () => void import('../web/gone').then(({ erase }) => erase()))

if (import.meta.env.PROD && 'serviceWorker' in navigator)
  void navigator.serviceWorker.register('/sw.js')
