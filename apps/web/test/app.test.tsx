import { expect, spyOn, test } from 'bun:test'

import {
  act,
  fireEvent,
  getConfig,
  render,
  screen
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createAgent } from '@ui-sdk/react/agent'

import { App } from '@/app'
import { Numbers } from '@/components/numbers'
import { PGP_KEY } from '@/content/pgp-key'
import { SECTIONS } from '@/content/site'
import { type Link, STACK } from '@/content/stack'
import { setSetting } from '@/lib/settings'
import { emit } from '@/lib/signals'

const agent = createAgent()
const trigger = () => screen.getByRole('button', { name: 'Terminal' })

test('an agent can find and use every control', async () => {
  render(<App page="home" />)
  const labels = agent
    .snapshot()
    // The snapshot ends with a note about what is still folded.
    .filter((entry) => !entry.offPage && entry.component !== 'closed')
    .map((entry) => entry.label)
  const tools = STACK.flatMap((shelf): readonly Link[] =>
    'hub' in shelf ? [shelf.hub, ...shelf.agents] : shelf.tools
  )
  expect(labels.toSorted()).toEqual(
    [
      'B.S.',
      'Copy key',
      'Motion',
      'Section: Home',
      'Stack',
      'Terminal',
      ...tools.map(({ name }) => name)
    ].toSorted()
  )

  const result = (await getConfig().asyncWrapper(() =>
    agent.act({ steps: [{ ref: 'Motion', action: 'toggle' }] })
  )) as Awaited<ReturnType<typeof agent.act>>
  expect(result.ok, result.error?.message).toBe(true)
  expect(screen.getByRole('button', { name: 'Motion' })).toHaveAttribute(
    'aria-pressed',
    'false'
  )
  expect(document.documentElement.dataset.motion).toBe('off')
})

test('the section menu leads to every section', async () => {
  const user = userEvent.setup()
  render(<App page="home" />)
  await user.click(screen.getByRole('button', { name: 'Section: Home' }))
  const items = await screen.findAllByRole('menuitem')
  expect(items.map((item) => item.getAttribute('href'))).toEqual([
    '#top',
    ...SECTIONS.map(({ id }) => `#${id}`)
  ])
  expect(items[0]).toHaveAttribute('aria-current', 'location')
})

test('a tool from the pile shows what it is for', async () => {
  const user = userEvent.setup()
  render(<App page="home" />)
  const shown = () =>
    Array.from(document.querySelectorAll('.pile-detail[data-open] h3')).map(
      (heading) => heading.textContent
    )
  const block = (name: string) => screen.getByRole('button', { name })
  expect(shown()).toEqual([])

  await user.click(block('Neon'))
  expect(block('Neon')).toHaveAttribute('aria-pressed', 'true')
  expect(shown()).toEqual(['Neon'])
  await user.click(block('Neon'))
  expect(shown()).toEqual([])

  // The harnesses come as a set, and only leave as one.
  const diagram = ['T3 Code and the harnesses it drives']
  await user.click(block('Codex'))
  expect(shown()).toEqual(diagram)
  await user.click(block('Claude Code'))
  expect(block('Claude Code')).toHaveAttribute('aria-pressed', 'true')
  expect(shown()).toEqual(diagram)
  await user.click(block('Next tool'))
  expect(shown()).toHaveLength(1)
  expect(shown()).not.toEqual(diagram)
  await user.keyboard('{Escape}')
  expect(shown()).toEqual([])
  expect(screen.queryByRole('button', { name: 'Back to the stack' })).toBeNull()
})

test('numbers keep their text while they roll', async () => {
  setSetting('motion', true)
  const { container } = render(<Numbers>{'About $8.5M in 2024'}</Numbers>)
  expect(await screen.findByText('$8.5M')).toHaveClass('sr-only')
  expect(container.querySelectorAll('number-flow-react')).toHaveLength(2)
  act(() => setSetting('motion', false))
  expect(container.querySelector('number-flow-react')).toBeNull()
  expect(container).toHaveTextContent('About $8.5M in 2024')
})

test('the terminal starts closed, whatever was saved before', () => {
  localStorage.setItem('settings', '{"motion":true,"hdr":true,"prompt":true}')
  render(<App page="home" />)
  expect(trigger()).toHaveAttribute('aria-expanded', 'false')
  expect(document.documentElement.dataset.terminal).toBe('off')
  expect(screen.queryByText('Starting the shell…')).toBeNull()
})

test('the shortcut opens the terminal, and the button closes it', async () => {
  const user = userEvent.setup()
  render(<App page="home" />)
  await user.keyboard('{Control>}k{/Control}')
  expect(trigger()).toHaveAttribute('aria-expanded', 'true')
  expect(document.documentElement.dataset.terminal).toBe('on')
  expect(await screen.findByRole('textbox', { name: 'Terminal' })).toHaveFocus()

  // That one erases to the end of the line in a shell, so it doesn't close it.
  await user.keyboard('{Control>}k{/Control}')
  expect(trigger()).toHaveAttribute('aria-expanded', 'true')
  await user.click(trigger())
  expect(trigger()).toHaveAttribute('aria-expanded', 'false')
  expect(trigger()).toHaveFocus()
  await user.keyboard('{Meta>}k{/Meta}')
  expect(trigger()).toHaveAttribute('aria-expanded', 'true')
})

test('a terminal that fills the screen takes the page out of the way', async () => {
  const user = userEvent.setup()
  const media = spyOn(globalThis, 'matchMedia').mockImplementation(
    (query) =>
      ({
        matches: query.includes('pointer: coarse'),
        addEventListener() {},
        removeEventListener() {}
      }) as never
  )
  render(<App page="home" />)
  const main = screen.getByRole('main')
  await user.click(trigger())
  expect(document.documentElement.dataset.covered).toBe('')
  expect(main).toHaveProperty('inert', true)
  await user.click(trigger())
  expect(document.documentElement.dataset.covered).toBeUndefined()
  expect(main).toHaveProperty('inert', false)
  media.mockRestore()
})

test('recordings wait to be seen, and for motion to be on', () => {
  const observers: IntersectionObserverCallback[] = []
  const observe = spyOn(globalThis, 'IntersectionObserver').mockImplementation(
    function (callback: IntersectionObserverCallback) {
      observers.push(callback)
      return { observe() {}, disconnect() {} } as never
    } as never
  )
  setSetting('motion', true)
  const { container } = render(<App page="home" />)
  const clips = () => Array.from(container.querySelectorAll('video'))
  expect(clips()).toHaveLength(0)

  act(() => {
    for (const seen of observers) {
      seen([{ isIntersecting: true } as IntersectionObserverEntry], {} as never)
    }
  })
  expect(clips()).toHaveLength(3)
  for (const clip of clips()) {
    expect(clip.muted).toBe(true)
    expect(clip.previousElementSibling?.querySelector('img')).toHaveAttribute(
      'alt'
    )
  }

  fireEvent.click(screen.getByRole('button', { name: 'Motion' }))
  expect(clips()).toHaveLength(0)
  observe.mockRestore()
})

test('the graduation slide stays folded until someone opens it', async () => {
  const user = userEvent.setup()
  render(<App page="home" />)
  const trigger = screen.getByRole('button', { name: 'B.S.' })
  expect(trigger).toHaveAttribute('aria-expanded', 'false')
  expect(screen.queryByAltText(/Buy Bitcoin/)).toBeNull()

  await user.click(trigger)
  expect(trigger).toHaveAttribute('aria-expanded', 'true')
  expect(await screen.findByAltText(/Buy Bitcoin/)).toBeInTheDocument()
})

test('copies the key and says so', async () => {
  userEvent.setup()
  const write = spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
  render(<App page="home" />)
  fireEvent.click(screen.getByRole('button', { name: 'Copy key' }))
  expect(await screen.findByText('Key copied')).toBeInTheDocument()
  expect(write).toHaveBeenCalledWith(PGP_KEY)
  write.mockRestore()
})

test('says when the clipboard is blocked', async () => {
  userEvent.setup()
  const write = spyOn(navigator.clipboard, 'writeText').mockRejectedValue(
    new DOMException('Blocked', 'NotAllowedError')
  )
  render(<App page="home" />)
  fireEvent.click(screen.getByRole('button', { name: 'Copy key' }))
  expect(
    await screen.findByText('The browser refused clipboard access')
  ).toBeInTheDocument()
  write.mockRestore()
})

test('deleting everything leaves a dead site, with a way back', async () => {
  setSetting('motion', false)
  render(<App page="home" />)
  act(() => emit('erase'))
  const heading = await screen.findByRole('heading', { name: '404: NOT_FOUND' })
  expect(heading).toHaveFocus()
  expect(screen.queryByRole('link')).toBeNull()
  const labels = agent
    .snapshot()
    .filter((entry) => !entry.offPage)
    .map((entry) => entry.label)
  expect(labels).toEqual(['Restore the site'])
})

test('the bright copy of a mark covers all of it', () => {
  const { container } = render(<App page="home" />)
  const lit = Array.from(container.querySelectorAll('svg image'))
  expect(lit.length).toBeGreaterThan(40)
  for (const image of lit) {
    const value = (name: string) => Number(image.getAttribute(name))
    const view = image.closest('svg')?.getAttribute('viewBox') ?? ''
    const [x = 0, y = 0, width = 0, height = 0] = view.split(' ').map(Number)
    expect(value('x')).toBeLessThan(x)
    expect(value('y')).toBeLessThan(y)
    expect(value('x') + value('width')).toBeGreaterThan(x + width)
    expect(value('y') + value('height')).toBeGreaterThan(y + height)
  }
})

test('the 404 page leads home', () => {
  render(<App page="not-found" />)
  expect(screen.getByRole('heading', { level: 1 })).toBeVisible()
  expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute(
    'href',
    '/'
  )
  expect(screen.getByRole('link', { name: 'Work' })).toHaveAttribute(
    'href',
    '/#work'
  )
})
