import { PGP_FILE, PGP_KEY } from '@/content/pgp-key'
import { SITE } from '@/content/site'

const robots = `User-agent: *
Allow: /

Sitemap: ${SITE.url}/sitemap.xml
`

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITE.url}/</loc></url>
</urlset>
`

// This is a page and not an app, and `browser` keeps it from being installed.
// Someone can still put it on a home screen, which is what the icons are for.
const manifest = {
  id: '/',
  name: SITE.name,
  short_name: SITE.name,
  description: SITE.summary,
  lang: 'en',
  dir: 'ltr',
  start_url: '/',
  scope: '/',
  display: 'browser',
  background_color: '#000000',
  theme_color: '#000000',
  icons: [
    { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    {
      src: '/icon-maskable-512.png',
      sizes: '512x512',
      type: 'image/png',
      purpose: 'maskable'
    },
    {
      src: '/icon-monochrome.svg',
      sizes: 'any',
      type: 'image/svg+xml',
      purpose: 'monochrome'
    }
  ]
}

/** What the site has at its root besides pages, by file name. */
export const files: Record<string, string> = {
  [PGP_FILE]: PGP_KEY,
  'robots.txt': robots,
  'sitemap.xml': sitemap,
  'manifest.webmanifest': JSON.stringify(manifest, undefined, 2)
}
