declare const self: ServiceWorkerGlobalScope
declare const VERSION: string
/** What the page can't start without, from `build/prerender.ts`. */
declare const ASSETS: string[]

// Pages come from the network and fall back to the last copy. Hashed assets
// never change, so they come from the cache. Anything older is thrown away,
// including what the previous site's worker left behind.
const CACHE = `grantburry-${VERSION}`

async function install() {
  const cache = await caches.open(CACHE)
  await cache.addAll(['/', ...ASSETS])
  await self.skipWaiting()
}

async function activate() {
  const keys = await caches.keys()
  const old = keys.filter((key) => key !== CACHE)
  await Promise.all(old.map((key) => caches.delete(key)))
  await self.clients.claim()
}

/** Answers right away, and keeps a copy for later if there is room. */
async function fetchAndKeep({ request, waitUntil }: Fetching) {
  const response = await fetch(request)
  if (response.ok) {
    const copy = response.clone()
    const keep = async () => {
      const cache = await caches.open(CACHE)
      await cache.put(request, copy)
    }
    waitUntil(keep().catch(() => {}))
  }
  return response
}

interface Fetching {
  request: Request
  waitUntil: (work: Promise<unknown>) => void
}

async function pageFor(fetching: Fetching) {
  try {
    return await fetchAndKeep(fetching)
  } catch {
    const { request } = fetching
    const copy = (await caches.match(request)) ?? (await caches.match('/'))
    return copy ?? Response.error()
  }
}

const assetFor = async (fetching: Fetching) =>
  (await caches.match(fetching.request)) ?? fetchAndKeep(fetching)

self.addEventListener('install', (event) => event.waitUntil(install()))
self.addEventListener('activate', (event) => event.waitUntil(activate()))
self.addEventListener('fetch', (event) => {
  const { request } = event
  const { origin, pathname } = new URL(request.url)
  if (request.method !== 'GET' || origin !== self.location.origin) return
  // Videos arrive in pieces, which the cache refuses to keep.
  if (request.headers.has('range')) return

  const fetching = {
    request,
    waitUntil: (work: Promise<unknown>) => event.waitUntil(work)
  }
  if (request.mode === 'navigate') event.respondWith(pageFor(fetching))
  else if (pathname.startsWith('/assets/'))
    event.respondWith(assetFor(fetching))
})
