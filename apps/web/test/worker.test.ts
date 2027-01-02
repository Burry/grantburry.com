import { expect, mock, test } from 'bun:test'
import { runInNewContext } from 'node:vm'

const ORIGIN = 'https://grantburry.com'

/** Runs the worker as `build/prerender.ts` makes it, over a fake network. */
const { outputs } = await Bun.build({
  entrypoints: [new URL('../worker/sw.ts', import.meta.url).pathname],
  define: { VERSION: '"new"', ASSETS: '["/assets/index.js"]' }
})
const code = (await outputs[0]?.text()) ?? ''

interface Lifecycle {
  waitUntil: (work: Promise<unknown>) => void
}

function start(
  network: (request: Request | string) => Promise<Response>,
  put = mock(() => Promise.resolve())
) {
  const listeners = new Map<string, (event: unknown) => void>()
  const kept = new Map<string, string>()
  const cache = {
    put,
    addAll: (paths: string[]) => {
      for (const path of paths) kept.set(path, `cached ${path}`)
      return Promise.resolve()
    }
  }
  const caches = {
    open: () => Promise.resolve(cache),
    match: (request: Request | string) => {
      const { pathname } = new URL(
        typeof request === 'string' ? request : request.url,
        ORIGIN
      )
      const text = kept.get(pathname)
      return Promise.resolve(
        text === undefined ? undefined : new Response(text)
      )
    },
    keys: () => Promise.resolve(['grantburry-old', 'grantburry-new']),
    delete: mock(() => Promise.resolve(true))
  }
  const scope = {
    addEventListener: (name: string, listener: (event: unknown) => void) =>
      listeners.set(name, listener),
    skipWaiting: () => Promise.resolve(),
    clients: { claim: () => Promise.resolve() },
    location: { origin: ORIGIN }
  }
  const globals = { self: scope, caches, fetch: network, URL, Response }
  runInNewContext(code, globals)

  async function live(name: string) {
    const work: Promise<unknown>[] = []
    const event: Lifecycle = { waitUntil: (task) => work.push(task) }
    listeners.get(name)?.(event)
    await Promise.all(work)
  }
  async function get(path: string, mode = 'cors', headers = {}) {
    let answer: Promise<Response> | undefined
    const work: Promise<unknown>[] = []
    const url = new URL(path, ORIGIN).href
    listeners.get('fetch')?.({
      request: { url, mode, method: 'GET', headers: new Headers(headers) },
      respondWith: (response: Promise<Response>) => (answer = response),
      waitUntil: (task: Promise<unknown>) => work.push(task)
    })
    const response = await answer
    await Promise.all(work)
    return response?.text()
  }
  return { live, get, put, caches }
}

const online = () => Promise.resolve(new Response('fresh'))
const offline = () => Promise.reject(new TypeError('Failed to fetch'))

test('pages come from the network, and from the cache without one', async () => {
  const connected = start(online)
  await connected.live('install')
  expect(await connected.get('/', 'navigate')).toBe('fresh')
  expect(connected.put).toHaveBeenCalledTimes(1)

  const alone = start(offline)
  await alone.live('install')
  expect(await alone.get('/', 'navigate')).toBe('cached /')
  expect(await alone.get('/nowhere', 'navigate')).toBe('cached /')
  expect(await alone.get('/assets/index.js')).toBe('cached /assets/index.js')
})

test('a cache without room changes nothing', async () => {
  const full = new DOMException('Full', 'QuotaExceededError')
  const put = mock(() => Promise.reject(full))
  const { live, get } = start(online, put)
  await live('install')
  expect(await get('/', 'navigate')).toBe('fresh')
  expect(await get('/assets/globe.js')).toBe('fresh')
  expect(put).toHaveBeenCalledTimes(2)
})

test('it leaves recordings and other sites to the browser', async () => {
  const { get } = start(online)
  expect(await get('/assets/eva.mp4', 'cors', { range: 'bytes=0-' })).toBe(
    undefined
  )
  expect(await get('https://example.com/assets/a.js')).toBe(undefined)
  expect(await get('/resume')).toBe(undefined)
})

test('a new version throws away the last one', async () => {
  const { live, caches } = start(online)
  await live('activate')
  expect(caches.delete.mock.calls).toEqual([['grantburry-old']] as never)
})
