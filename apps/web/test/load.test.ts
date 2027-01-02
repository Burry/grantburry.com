import {
  afterAll,
  afterEach,
  beforeEach,
  expect,
  mock,
  spyOn,
  test
} from 'bun:test'

import { load, wasOpen } from '@/lib/load'

const ENTRY = '/assets/index-old.js'
const gone = new TypeError('Failed to fetch dynamically imported module')

let life: AbortController
let page: string
/** Lets every wait pass at once, like a connection that returns. */
let hurry: ReturnType<typeof setInterval>

const quiet = spyOn(console, 'warn')
const reload = spyOn(location, 'reload')
const get = spyOn(globalThis, 'fetch')
const entry = spyOn(document, 'querySelector')

beforeEach(() => {
  life = new AbortController()
  page = ENTRY
  sessionStorage.clear()
  quiet.mockReturnValue()
  reload.mockReturnValue()
  get.mockImplementation((() =>
    Promise.resolve(new Response(`<script src="${page}">`))) as never)
  // happy-dom would try to run a real one.
  entry.mockReturnValue({ getAttribute: () => ENTRY } as never)
  hurry = setInterval(() => dispatchEvent(new Event('online')), 1)
})

afterAll(() => {
  for (const spy of [quiet, reload, get, entry]) spy.mockRestore()
})

afterEach(() => {
  clearInterval(hurry)
  life.abort()
  for (const spy of [quiet, reload, get, entry]) spy.mockReset()
  delete document.documentElement.dataset.terminal
})

const failing = (times: number) => {
  const download = mock(() => Promise.resolve('here'))
  for (let i = 0; i < times; i++) download.mockRejectedValueOnce(gone)
  return download
}

test('a hiccup goes unnoticed', async () => {
  const trouble = mock()
  expect(await load(failing(1), life.signal, trouble)).toBe('here')
  expect(trouble).not.toHaveBeenCalled()
  expect(get).not.toHaveBeenCalled()
})

test('someone hears when it takes longer, and it still gets there', async () => {
  const trouble = mock()
  expect(await load(failing(4), life.signal, trouble)).toBe('here')
  expect(trouble).toHaveBeenCalled()
  expect(reload).not.toHaveBeenCalled()
})

test('it gives up at some point, or when it is no longer needed', async () => {
  const forever = failing(100)
  await expect(load(forever, life.signal)).rejects.toBe(gone)
  expect(forever.mock.calls.length).toBeLessThan(10)

  const stopped = failing(100)
  const result = load(stopped, life.signal)
  life.abort()
  await expect(result).rejects.toThrow()
  expect(stopped).toHaveBeenCalledTimes(1)
})

test('an outdated page renews itself once, and opens the terminal again', async () => {
  page = '/assets/index-new.js'
  document.documentElement.dataset.terminal = ''
  void load(failing(100), life.signal).catch(() => {})
  await Bun.sleep(30)
  expect(reload).toHaveBeenCalledTimes(1)
  expect(wasOpen()).toBe(true)
  expect(wasOpen()).toBe(false)

  // If that didn't help, doing it again won't either.
  const trouble = mock()
  await load(failing(3), life.signal, trouble)
  expect(reload).toHaveBeenCalledTimes(1)
  expect(trouble).toHaveBeenCalled()
})
