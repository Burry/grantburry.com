import {
  CacheFirst,
  cacheNames,
  NetworkOnly,
  type PrecacheEntry,
  Serwist
} from 'serwist'

declare const self: ServiceWorkerGlobalScope
/** The page and what it can't start without, from `build/worker.ts`. */
declare const MANIFEST: PrecacheEntry[]

/** Also what older workers left behind, and the one of the previous site. */
async function dropOldCaches() {
  const keys = await caches.keys()
  const old = keys.filter((key) => key !== cacheNames.precache)
  await Promise.all(old.map((key) => caches.delete(key)))
}

self.addEventListener('activate', (event) => event.waitUntil(dropOldCaches()))

new Serwist({
  precacheEntries: MANIFEST,
  // Otherwise / would be the saved page, also while there is a newer one.
  precacheOptions: { directoryIndex: '' },
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    {
      matcher: ({ request }) => request.mode === 'navigate',
      handler: new NetworkOnly()
    },
    {
      // Hashed files never change. Videos arrive in pieces, which can't be kept.
      matcher: ({ request, sameOrigin, url }) =>
        sameOrigin &&
        url.pathname.startsWith('/assets/') &&
        !request.headers.has('range'),
      handler: new CacheFirst({ cacheName: 'assets' })
    }
  ],
  fallbacks: {
    entries: [
      {
        url: '/index.html',
        matcher: ({ request }) => request.mode === 'navigate'
      }
    ]
  }
}).addEventListeners()
