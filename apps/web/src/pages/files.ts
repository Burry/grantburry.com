import { PGP_KEY } from '@/content/pgp-key'
import { SITE } from '@/content/site'

const robots = `User-agent: *
Allow: /

Sitemap: ${SITE.url}/sitemap.xml
`

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITE.url}/</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod></url>
</urlset>
`

const manifest = {
  name: SITE.name,
  short_name: SITE.name,
  description: SITE.summary,
  start_url: '/',
  display: 'standalone',
  background_color: '#000000',
  theme_color: '#000000',
  icons: [192, 512].map((size) => ({
    src: `/android-chrome-${size}x${size}.png`,
    sizes: `${size}x${size}`,
    type: 'image/png'
  }))
}

/** What the site has at its root besides pages, by file name. */
export const files: Record<string, string> = {
  'key.asc': PGP_KEY,
  'robots.txt': robots,
  'sitemap.xml': sitemap,
  'manifest.webmanifest': JSON.stringify(manifest, undefined, 2)
}
