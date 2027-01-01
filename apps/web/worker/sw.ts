declare const self: ServiceWorkerGlobalScope
declare const VERSION: string

// Pages come from the network and fall back to the last copy. Hashed assets
// never change, so they come from the cache. Anything older is thrown away,
// including what the previous site's worker left behind.
const CACHE = `grantburry-${VERSION}`

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        cache.addAll(['/', '/icon.svg', '/manifest.webmanifest'])
      )
      .then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  )
})

async function remember(request: Request, response: Response) {
  if (response.ok) {
    const cache = await caches.open(CACHE)
    await cache.put(request, response.clone())
  }
  return response
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== location.origin) return
  // Videos arrive in pieces, which the cache refuses to keep.
  if (request.headers.has('range')) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => remember(request, response))
        .catch(
          async () =>
            (await caches.match(request)) ??
            (await caches.match('/')) ??
            Response.error()
        )
    )
  } else if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches
        .match(request)
        .then(
          async (cached) => cached ?? remember(request, await fetch(request))
        )
    )
  }
})
