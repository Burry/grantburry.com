import { afterEach, expect, spyOn, test } from 'bun:test'

import { screen, waitFor } from '@testing-library/dom'
import userEvent from '@testing-library/user-event'

import { PGP_KEY } from '@/content/pgp-key'
import { SECTIONS, SITE } from '@/content/site'
import { STACK, toolsOf } from '@/content/stack'
import { mount } from '@/islands'
import { setSetting } from '@/lib/settings'
import { emit } from '@/lib/signals'
import { render } from '@/pages'
import * as terminal from '@/shell/terminal'

const root = document.documentElement
const control = (name: string) => screen.getByRole('button', { name })
const trigger = () => control('Terminal')

let stop = () => {}

/** Shows the real page, after something may have happened to it. */
function open(change?: () => void) {
  const { body } = render('home', { origin: SITE.url, picture: '' })
  document.body.innerHTML = `<div id="root">${body}</div>`
  change?.()
  stop = mount()
  return userEvent.setup()
}

/** Stands in for scrolling, which the fake page can't do. */
function watchers() {
  const observers = new Map<Element, (seen: boolean) => void>()
  const observer = spyOn(globalThis, 'IntersectionObserver').mockImplementation(
    function (callback: IntersectionObserverCallback) {
      const observe = (target: Element) =>
        observers.set(target, (isIntersecting) =>
          callback(
            [
              { isIntersecting, intersectionRatio: Number(isIntersecting) }
            ] as never,
            {} as never
          )
        )
      return { observe, disconnect() {} } as never
    } as never
  )
  return {
    see: (target: Element, seen = true) => observers.get(target)?.(seen),
    restore: () => observer.mockRestore()
  }
}

afterEach(() => {
  stop()
  setSetting('motion', true)
})

test('every control has a name of its own', () => {
  open()
  const names = screen
    .getAllByRole('button')
    .map(
      (button) =>
        button.getAttribute('aria-label') ?? button.textContent?.trim()
    )
  expect(names.toSorted()).toEqual(
    [
      'B.S.',
      'Copy key',
      'Motion',
      'Section: Home',
      'Terminal',
      ...STACK.flatMap(toolsOf).map(({ name }) => name)
    ].toSorted()
  )
})

test('everything stops, and can start again', async () => {
  const user = open()
  await user.click(control('Neon'))
  await user.click(control('B.S.'))
  await user.click(trigger())
  stop()
  for (const name of ['terminal', 'covered', 'reach'])
    expect(root.dataset).not.toHaveProperty(name)
  expect(document.querySelector('number-flow')).toBeNull()
  expect(document.querySelector('.pile-detail[data-open]')).toBeNull()
  expect(document.querySelector('#slide')).toHaveProperty('hidden', true)
  expect(trigger()).toHaveAttribute('aria-expanded', 'false')
  expect(document.querySelector('#terminal')).toBeEmptyDOMElement()
  await user.click(control('Neon'))
  expect(control('Neon')).toHaveAttribute('aria-pressed', 'false')

  stop = mount()
  await user.click(control('Neon'))
  expect(control('Neon')).toHaveAttribute('aria-pressed', 'true')
})

test('a part that fails leaves the rest alone', async () => {
  const report = spyOn(globalThis, 'reportError').mockReturnValue()
  const user = open(() => document.querySelector('.pile canvas')?.remove())
  expect(report).toHaveBeenCalledTimes(1)
  report.mockRestore()
  await user.click(control('B.S.'))
  expect(control('B.S.')).toHaveAttribute('aria-expanded', 'true')
})

test('the motion control stops everything that moves', async () => {
  const user = open()
  expect(control('Motion')).toHaveAttribute('aria-pressed', 'true')
  await user.click(control('Motion'))
  expect(control('Motion')).toHaveAttribute('aria-pressed', 'false')
  expect(root.dataset.motion).toBe('off')
})

test('the section list leads to every section, and closes behind them', async () => {
  const hide = spyOn(HTMLElement.prototype, 'hidePopover')
  const user = open()
  const list = screen.getByRole('navigation', { name: 'Sections' })
  const links = Array.from(list.querySelectorAll('a'))
  expect(links.map((link) => link.getAttribute('href'))).toEqual([
    '#top',
    ...SECTIONS.map(({ id }) => `#${id}`)
  ])
  expect(links[0]).toHaveAttribute('aria-current', 'location')
  if (links[2]) await user.click(links[2])
  expect(hide).toHaveBeenCalled()
  hide.mockRestore()
})

test('a tool from the pile shows what it is for', async () => {
  const user = open()
  const shown = () =>
    Array.from(
      document.querySelectorAll('.pile-detail[data-open] h3'),
      (heading) => heading.textContent
    )
  expect(shown()).toEqual([])
  await user.click(control('Neon'))
  expect(control('Neon')).toHaveAttribute('aria-pressed', 'true')
  expect(shown()).toEqual(['Neon'])
  await user.click(control('Neon'))
  expect(shown()).toEqual([])

  // The harnesses come as a set, and only leave as one.
  const diagram = ['T3 Code and the harnesses it drives']
  await user.click(control('Codex'))
  expect(shown()).toEqual(diagram)
  await user.click(control('Claude Code'))
  expect(control('Claude Code')).toHaveAttribute('aria-pressed', 'true')
  expect(shown()).toEqual(diagram)
  await user.click(control('Next tool'))
  expect(shown()).toHaveLength(1)
  expect(shown()).not.toEqual(diagram)
  await user.keyboard('{Escape}')
  expect(shown()).toEqual([])
  expect(screen.queryByRole('button', { name: 'Back to the stack' })).toBeNull()
})

test('the pile falls once, and a tool goes back to where it lay', async () => {
  const { see, restore } = watchers()
  let now = performance.now()
  const due: FrameRequestCallback[] = []
  const frames = spyOn(globalThis, 'requestAnimationFrame').mockImplementation(
    (callback) => due.push(callback)
  )
  const clock = spyOn(performance, 'now').mockImplementation(() => now)
  /** Until the pile stands still, and says how many seconds that took. */
  function run() {
    const from = now
    do {
      now += 1000 / 60
      for (const frame of due.splice(0)) frame(now)
    } while (pile?.hasAttribute('data-moving') && now - from < 10_000)
    return (now - from) / 1000
  }
  const user = open(() =>
    Object.defineProperty(document.querySelector('.pile'), 'clientWidth', {
      value: 16 * 16
    })
  )
  const pile = document.querySelector('.pile')
  const blocks = Array.from(
    document.querySelectorAll<HTMLElement>('.pile [data-block]')
  )
  const places = () => blocks.map(({ style }) => style.transform)
  if (pile) see(pile)
  const fall = run()
  expect(fall).toBeGreaterThan(1.5)
  expect(fall).toBeLessThan(8)
  const landed = places()
  expect(new Set(landed).size).toBe(blocks.length)

  for (const name of ['Neon', 'Codex']) {
    await user.click(control(name))
    expect(run()).toBeLessThan(1.5)
    const gone = blocks.filter((block) => block.hasAttribute('data-gone'))
    expect(gone.every(({ style }) => Number(style.opacity) === 0)).toBe(true)
    expect(gone).not.toContain(control(name))
    expect(places()).not.toEqual(landed)
    await user.click(control('Back to the stack'))
    expect(run()).toBeLessThan(1.5)
    expect(places()).toEqual(landed)
    expect(blocks.every(({ style }) => Number(style.opacity) === 1)).toBe(true)
  }
  clock.mockRestore()
  frames.mockRestore()
  restore()
})

test('the arrow keys move through the pile, which is one stop for Tab', async () => {
  const user = open()
  const stops = () =>
    document.querySelectorAll('.pile [data-block][tabindex="0"]')
  expect(stops()).toHaveLength(1)
  await user.click(control('Bun'))
  await user.keyboard('{ArrowRight}')
  expect(control('TypeScript')).toHaveFocus()
  expect(control('TypeScript')).toHaveAttribute('aria-pressed', 'true')
  expect(stops()).toHaveLength(1)
  await user.click(control('Back to the stack'))
  expect(control('TypeScript')).toHaveFocus()
})

test('the map switches between lived, traveled and skied', async () => {
  const user = open()
  const tab = (name: string) => screen.getByRole('tab', { name })
  const panels = () => screen.getAllByRole('tabpanel').map((panel) => panel.id)
  expect(panels()).toEqual(['lived'])
  await user.click(tab('Skied'))
  expect(panels()).toEqual(['skied'])
  expect(tab('Skied')).toHaveAttribute('aria-selected', 'true')
  await user.keyboard('{ArrowRight}')
  expect(tab('Lived')).toHaveFocus()
  expect(panels()).toEqual(['lived'])
  await user.keyboard('{ArrowRight}')
  expect(panels()).toEqual(['traveled'])

  // Someone searched the page for a word in another map.
  const match = new Event('beforematch', { bubbles: true })
  document.querySelector('#skied')?.dispatchEvent(match)
  expect(panels()).toEqual(['skied'])
})

test('numbers keep their text while they roll', async () => {
  const { see, restore } = watchers()
  open()
  const [year, other] = document.querySelectorAll('#work .numeral')
  if (!year || !other) throw new Error('There are no numbers')
  see(year)
  await waitFor(() => expect(year.querySelector('number-flow')).toBeTruthy())
  expect(year.querySelector('.sr-only')).toHaveTextContent('2024')
  expect(other.querySelector('number-flow')).toBeNull()
  setSetting('motion', false)
  expect(document.querySelector('number-flow')).toBeNull()
  expect(year.innerHTML).toBe('2024')
  restore()
})

test('the shortcut opens the terminal, and the button closes it', async () => {
  const user = open()
  expect(trigger()).toHaveAttribute('aria-expanded', 'false')
  await user.keyboard('{Control>}k{/Control}')
  expect(trigger()).toHaveAttribute('aria-expanded', 'true')
  expect(root.dataset).toHaveProperty('terminal')
  await waitFor(() =>
    expect(screen.getByRole('textbox', { name: 'Terminal' })).toHaveFocus()
  )

  // That one erases to the end of the line in a shell, so it doesn't close it.
  await user.keyboard('{Control>}k{/Control}')
  expect(trigger()).toHaveAttribute('aria-expanded', 'true')
  await user.click(trigger())
  expect(trigger()).toHaveAttribute('aria-expanded', 'false')
  expect(trigger()).toHaveFocus()
  await user.keyboard('{Meta>}k{/Meta}')
  expect(trigger()).toHaveAttribute('aria-expanded', 'true')
})

test('a terminal that didn’t download says so, and keeps trying', async () => {
  const start = spyOn(terminal, 'startTerminal')
  for (let i = 0; i < 3; i++)
    start.mockRejectedValueOnce(new TypeError('Failed to fetch'))
  const warn = spyOn(console, 'warn').mockReturnValue()
  const get = spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError())
  const user = open()
  await user.click(trigger())
  expect(
    await screen.findByText(/^The shell is still on its way/)
  ).toBeVisible()
  dispatchEvent(new Event('online'))
  await waitFor(() => expect(start).toHaveBeenCalledTimes(3))
  dispatchEvent(new Event('online'))
  expect(
    await screen.findByRole('textbox', { name: 'Terminal' })
  ).toBeInTheDocument()
  for (const spy of [start, warn, get]) spy.mockRestore()
})

test('a terminal that fills the screen takes the page out of the way', async () => {
  setSetting('motion', false)
  const media = spyOn(globalThis, 'matchMedia').mockImplementation(
    (query) =>
      ({
        matches: query.includes('pointer: coarse'),
        addEventListener() {},
        removeEventListener() {}
      }) as never
  )
  const user = open()
  const main = screen.getByRole('main')
  await user.click(trigger())
  expect(root.dataset).toHaveProperty('covered')
  expect(main).toHaveProperty('inert', true)
  await user.click(trigger())
  expect(root.dataset).not.toHaveProperty('covered')
  expect(main).toHaveProperty('inert', false)
  media.mockRestore()
})

test('recordings play while they can be seen, and motion is on', () => {
  const { see, restore } = watchers()
  const play = spyOn(HTMLMediaElement.prototype, 'play').mockRejectedValue(
    new DOMException('Not now', 'NotAllowedError')
  )
  open()
  const [clip, ...others] = Array.from(document.querySelectorAll('video'))
  if (!clip) throw new Error('There is no recording')
  expect(clip.hasAttribute('src')).toBe(false)

  see(clip)
  expect(clip).toHaveAttribute('src', clip.dataset.clip)
  expect(clip.muted).toBe(true)
  expect(play).toHaveBeenCalled()
  expect(others.some((other) => other.hasAttribute('src'))).toBe(false)

  // The browser refused, and may have changed its mind.
  play.mockClear()
  dispatchEvent(new Event('pointerup'))
  expect(play).toHaveBeenCalledTimes(1)

  setSetting('motion', false)
  expect(clip.hasAttribute('src')).toBe(false)
  setSetting('motion', true)
  expect(clip.hasAttribute('src')).toBe(true)
  see(clip, false)
  expect(clip.hasAttribute('src')).toBe(false)
  restore()
  play.mockRestore()
})

test('the graduation slide stays folded until someone opens it', async () => {
  setSetting('motion', false)
  const user = open()
  const slide = document.querySelector('#slide')
  expect(slide).toHaveProperty('hidden', true)
  await user.click(control('B.S.'))
  expect(control('B.S.')).toHaveAttribute('aria-expanded', 'true')
  expect(slide).toHaveProperty('hidden', false)
  await user.click(control('B.S.'))
  expect(slide).toHaveProperty('hidden', true)
})

test('copies the key and says so', async () => {
  const user = open()
  const write = spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
  await user.click(control('Copy key'))
  expect(screen.getByText('The key is on your clipboard.')).toBeInTheDocument()
  expect(write).toHaveBeenCalledWith(PGP_KEY)
  write.mockRestore()
})

test('says when the clipboard is blocked', async () => {
  const user = open()
  const write = spyOn(navigator.clipboard, 'writeText').mockRejectedValue(
    new DOMException('Blocked', 'NotAllowedError')
  )
  await user.click(control('Copy key'))
  expect(
    screen.getByText('The browser refused access to the clipboard.')
  ).toBeInTheDocument()
  write.mockRestore()
})

test('deleting everything leaves a dead site, with a way back', async () => {
  setSetting('motion', false)
  open()
  emit('erase')
  const heading = await screen.findByRole('heading', { name: '404: NOT_FOUND' })
  expect(heading).toHaveFocus()
  expect(screen.queryByRole('link')).toBeNull()
  expect(screen.getAllByRole('button')).toEqual([control('Restore the site')])
})
