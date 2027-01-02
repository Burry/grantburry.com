import {
  CacheFirst,
  cacheNames,
  NavigationRoute,
  NetworkOnly,
  type PrecacheEntry,
  PrecacheFallbackPlugin,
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

const serwist = new Serwist({
  precacheEntries: MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    {
      // Hashed files never change. Videos arrive in pieces, which can't be kept.
      matcher: ({ request, sameOrigin, url }) =>
        sameOrigin &&
        url.pathname.startsWith('/assets/') &&
        !request.headers.has('range'),
      handler: new CacheFirst({ cacheName: 'assets' })
    }
  ]
})

const savedPage = new PrecacheFallbackPlugin({
  fallbackUrls: ['/index.html'],
  serwist
})
// Serwist looks among the saved files first, where an old page would be found
// while there is a newer one. So this goes in front of that.
serwist.routes
  .get('GET')
  ?.unshift(new NavigationRoute(new NetworkOnly({ plugins: [savedPage] })))

serwist.addEventListeners()
