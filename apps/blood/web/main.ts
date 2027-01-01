import './vendor/canvas2d.js'

import { getSettings, onSettings } from '@/lib/settings'
import { on } from '@/lib/signals'
import { avoidKeyboard, holdZoom, trackReach } from '@/lib/viewport'

import { listen, tell } from './bridge'
import { playDemos } from './demos'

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
  void import('./numbers').then(({ rollNumbers }) => rollNumbers())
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
const load = () => import('./terminal')

function start(panel: HTMLElement) {
  note('Starting the shell…')
  running = load()
    .then(({ startTerminal }) =>
      startTerminal(panel, {
        exit: () => tell('dock', 'exit'),
        uncover: () => tell('dock', 'show page'),
        title: (folder) => tell('dock', `folder ${folder}`)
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
  if (waiting) tell('light', 'play')
  waiting = false
}
const timer = setTimeout(fallBack, PATIENCE)

async function light() {
  const grid = document.querySelector<HTMLCanvasElement>('#grid')
  const letters = document.querySelector<HTMLCanvasElement>('#letters')
  if (!grid || !letters) return
  const force = new URLSearchParams(location.search).has('software')
  try {
    const { mountScene } = await import('./scene')
    const running = await mountScene(
      { grid, letters },
      { settled: () => !waiting, force }
    )
    if (!running) return fallBack()
    waiting = false
    tell('light', 'scene')
    root.dataset.intro = 'done'
  } catch (error) {
    console.warn('The scene failed to start:', error)
    fallBack()
  } finally {
    clearTimeout(timer)
  }
}

listen({ load: () => void load(), toggle }, () => void light())
on('erase', () => void import('./gone').then(({ erase }) => erase()))

if (import.meta.env.PROD && 'serviceWorker' in navigator)
  void navigator.serviceWorker.register('/sw.js')
