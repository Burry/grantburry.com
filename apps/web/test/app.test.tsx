import { expect, spyOn, test } from 'bun:test'

import {
  act,
  fireEvent,
  getConfig,
  render,
  screen,
  within
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createAgent } from '@ui-sdk/react/agent'

import { App } from '@/app'
import { PGP_KEY } from '@/content/pgp-key'
import { DESCRIPTORS } from '@/content/site'
import { setSetting } from '@/lib/settings'

const agent = createAgent()
const command = () => screen.getByLabelText<HTMLInputElement>('Command')
const log = () => screen.getByRole('log', { hidden: true })

test('an agent can find and use every control', async () => {
  render(<App page="home" />)
  const labels = agent
    .snapshot()
    .filter((entry) => !entry.offPage)
    .map((entry) => entry.label)
  expect(labels.toSorted()).toEqual([
    'B.S.',
    'Command',
    'Command prompt',
    'Copy key',
    'HDR',
    'Motion'
  ])

  const result = (await getConfig().asyncWrapper(() =>
    agent.act({
      steps: [
        { ref: 'Command', action: 'setValue', args: ['whoami'] },
        { ref: 'Motion', action: 'toggle' }
      ]
    })
  )) as Awaited<ReturnType<typeof agent.act>>
  expect(result.ok, result.error?.message).toBe(true)
  expect(command().value).toBe('whoami')
  expect(screen.getByRole('button', { name: 'Motion' })).toHaveAttribute(
    'aria-pressed',
    'false'
  )
  expect(document.documentElement.dataset.motion).toBe('off')
})

test('the terminal answers, completes and remembers', async () => {
  const user = userEvent.setup()
  render(<App page="home" />)
  await user.keyboard('{Control>}k{/Control}')
  expect(command()).toHaveFocus()

  await user.keyboard('who{ArrowRight}{Enter}')
  expect(await within(log()).findByText(DESCRIPTORS[0])).toBeInTheDocument()
  expect(command().value).toBe('')

  await user.keyboard('{ArrowUp}')
  expect(command().value).toBe('whoami')
  await user.keyboard('{Enter}')
  expect(await within(log()).findByText(DESCRIPTORS[1])).toBeInTheDocument()

  await user.keyboard('clear{Enter}')
  expect(log()).toBeEmptyDOMElement()
})

test('the prompt folds away, comes back and keeps its history', async () => {
  const user = userEvent.setup()
  render(<App page="home" />)
  const trigger = screen.getByRole('button', { name: 'Command prompt' })
  expect(trigger).toHaveAttribute('aria-expanded', 'true')
  await user.type(command(), 'whoami{Enter}')
  expect(await within(log()).findByText(DESCRIPTORS[0])).toBeInTheDocument()

  await user.type(command(), 'exit{Enter}')
  expect(trigger).toHaveAttribute('aria-expanded', 'false')
  expect(trigger).toHaveFocus()
  expect(document.documentElement.dataset.prompt).toBe('off')
  expect(screen.queryByRole('textbox', { name: 'Command' })).toBeNull()

  await user.keyboard('{Control>}k{/Control}')
  expect(trigger).toHaveAttribute('aria-expanded', 'true')
  expect(command()).toHaveFocus()
  expect(within(log()).getByText(DESCRIPTORS[0])).toBeInTheDocument()

  await user.click(trigger)
  expect(document.documentElement.dataset.prompt).toBe('off')
  await user.click(trigger)
  expect(command()).toHaveFocus()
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
