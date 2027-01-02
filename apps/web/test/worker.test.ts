import { expect, mock, test } from 'bun:test'
import { runInNewContext } from 'node:vm'

const ORIGIN = 'https://grantburry.com'

/** Runs the worker as `build/worker.ts` makes it, over a fake network. */
const { outputs } = await Bun.build({
  entrypoints: [new URL('../worker/sw.ts', import.meta.url).pathname],
  format: 'iife',
  define: {
    MANIFEST: JSON.stringify([
      { url: 'index.html', revision: 'new' },
      'assets/index.js'
    ]),
    'process.env.NODE_ENV': '"production"'
  }
})
const code = (await outputs[0]?.text()) ?? ''

type Network = (path: string) => Promise<Response>
const addressOf = (request: Request | string) =>
  new URL(typeof request === 'string' ? request : request.url, ORIGIN).href

/** Only what the worker needs: one entry for each address. */
function createCache() {
  const kept = new Map<string, Response>()
  return {
    put: mock((request: Request | string, response: Response) => {
      kept.set(addressOf(request), response)
      return Promise.resolve()
    }),
    match: (request: Request | string) =>
      Promise.resolve(kept.get(addressOf(request))?.clone()),
    keys: () =>
      Promise.resolve(Array.from(kept.keys(), (url) => new Request(url))),
    delete: (request: Request | string) =>
      Promise.resolve(kept.delete(addressOf(request)))
  }
}

class WorkerEvent extends Event {
  answer: Promise<Response> | undefined
  readonly request: Request
  private readonly work: Promise<unknown>[] = []
  constructor(name: string, request = new Request(ORIGIN)) {
    super(name)
    this.request = request
  }
  respondWith(answer: Promise<Response>) {
    this.answer = answer
  }
  waitUntil(task: Promise<unknown>) {
    this.work.push(task)
  }
  async done() {
    // Work can lead to more of it.
    for (const task of this.work) await task
  }
}

function start(network: Network, left: readonly string[] = []) {
  const stored = new Map(left.map((name) => [name, createCache()]))
  const open = (name: string) => {
    const cache = stored.get(name) ?? createCache()
    stored.set(name, cache)
    return Promise.resolve(cache)
  }
  const target = new EventTarget()
  const scope = Object.assign(target, {
    caches: {
      open,
      keys: () => Promise.resolve([...stored.keys()]),
      delete: (name: string) => Promise.resolve(stored.delete(name)),
      match: async (
        request: Request | string,
        { cacheName }: { cacheName: string }
      ) => stored.get(cacheName)?.match(request)
    },
    fetch: (request: Request | string) =>
      network(new URL(addressOf(request)).pathname),
    location: new URL('/sw.js', ORIGIN),
    registration: { scope: `${ORIGIN}/` },
    skipWaiting: () => Promise.resolve(),
    clients: { claim: () => Promise.resolve() },
    ExtendableEvent: WorkerEvent,
    FetchEvent: WorkerEvent,
    Headers,
    Request,
    Response,
    URL,
    setTimeout
  })
  runInNewContext(code, Object.assign(scope, { self: scope }))

  async function live(name: string) {
    const event = new WorkerEvent(name)
    target.dispatchEvent(event)
    await event.done()
  }
  async function get(path: string, mode = 'cors', headers = {}) {
    const request = new Request(new URL(path, ORIGIN), { headers })
    Object.defineProperty(request, 'mode', { value: mode })
    const event = new WorkerEvent('fetch', request)
    target.dispatchEvent(event)
    const response = await event.answer
    const text = await response?.text()
    await event.done().catch(() => {})
    return text
  }
  return { live, get, open, stored }
}

const online = (path: string) => Promise.resolve(new Response(`fresh ${path}`))
const offline = () => Promise.reject(new TypeError('Failed to fetch'))

/** A visitor whose connection can go away after the worker was installed. */
async function visit(left?: readonly string[]) {
  let network: Network = online
  const worker = start((path) => network(path), left)
  await worker.live('install')
  await worker.live('activate')
  return Object.assign(worker, {
    disconnect: () => {
      network = offline
    },
    deploy: () => {
      network = (path) => Promise.resolve(new Response(`newer ${path}`))
    }
  })
}

test('pages come from the network, and from the cache without one', async () => {
  const { get, disconnect } = await visit()
  expect(await get('/', 'navigate')).toBe('fresh /')
  expect(await get('/nowhere', 'navigate')).toBe('fresh /nowhere')

  disconnect()
  expect(await get('/', 'navigate')).toBe('fresh /index.html')
  expect(await get('/nowhere', 'navigate')).toBe('fresh /index.html')
  expect(await get('/assets/index.js')).toBe('fresh /assets/index.js')
})

test('a saved page never stands in for a newer one', async () => {
  const { get, deploy, disconnect } = await visit()
  const addresses = ['/', '/index.html', '/index', '/index.html?utm_source=a']
  deploy()
  for (const address of addresses)
    expect(await get(address, 'navigate')).toStartWith('newer /')

  disconnect()
  for (const address of addresses)
    expect(await get(address, 'navigate')).toBe('fresh /index.html')
})

test('it keeps hashed files that it has seen', async () => {
  const { get, disconnect } = await visit()
  expect(await get('/assets/globe.js')).toBe('fresh /assets/globe.js')
  disconnect()
  expect(await get('/assets/globe.js')).toBe('fresh /assets/globe.js')
})

test('a cache without room changes nothing', async () => {
  const { get, open } = await visit()
  const { put } = await open('assets')
  put.mockRejectedValue(new DOMException('Full', 'QuotaExceededError'))
  expect(await get('/assets/globe.js')).toBe('fresh /assets/globe.js')
  expect(put).toHaveBeenCalledTimes(1)
})

test('it leaves recordings and other sites to the browser', async () => {
  const { get } = await visit()
  expect(await get('/assets/eva.mp4', 'cors', { range: 'bytes=0-' })).toBe(
    undefined
  )
  expect(await get('https://example.com/assets/a.js')).toBe(undefined)
  expect(await get('/resume')).toBe(undefined)
})

test('a new version throws away everything that older ones kept', async () => {
  const { stored } = await visit(['grantburry-old', 'workbox-old', 'assets'])
  expect([...stored.keys()]).toEqual([`serwist-precache-v2-${ORIGIN}/`])
})
