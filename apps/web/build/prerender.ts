import { rm } from 'node:fs/promises'
import type { ServerResponse } from 'node:http'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import type { Plugin } from 'vite'

import type { Page } from '../src/app.tsx'
import { PGP_KEY } from '../src/content/pgp-key.ts'
import { AWARDS, JOB, LINKS, SCHOOL, SITE } from '../src/content/site.ts'

type Render = (page: Page) => Promise<string>

const SERVER_ENTRY = '/src/entry-server.tsx'
const SERVER_OUT = 'dist/.server'

const PICTURE = {
  file: 'open-graph.jpg',
  width: 1200,
  height: 630,
  alt: `The gb logo in white light over a dark grid, above the words “${SITE.description}”`
}

/** Previews have to name themselves, or their picture would not exist yet. */
function origin() {
  const { VERCEL_ENV, VERCEL_BRANCH_URL, VERCEL_URL } = process.env
  const host = VERCEL_BRANCH_URL ?? VERCEL_URL
  return VERCEL_ENV === 'preview' && host ? `https://${host}` : SITE.url
}

const escape = (text: string) => Bun.escapeHTML(text)

/** The same facts for search engines, as schema.org describes them. */
function graph(image: string) {
  const id = (name: string) => ({ '@id': `${SITE.url}/#${name}` })
  const profiles = ['linkedin', 'github', 'x']
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        ...id('website'),
        url: `${SITE.url}/`,
        name: SITE.name,
        description: SITE.summary,
        inLanguage: 'en-US',
        publisher: id('person')
      },
      {
        '@type': 'ProfilePage',
        ...id('page'),
        url: `${SITE.url}/`,
        name: SITE.name,
        description: SITE.summary,
        inLanguage: 'en-US',
        isPartOf: id('website'),
        mainEntity: id('person'),
        primaryImageOfPage: {
          '@type': 'ImageObject',
          url: image,
          width: PICTURE.width,
          height: PICTURE.height,
          caption: PICTURE.alt
        }
      },
      {
        '@type': 'Person',
        ...id('person'),
        name: SITE.name,
        givenName: 'Grant',
        familyName: 'Burry',
        url: `${SITE.url}/`,
        description: SITE.description,
        worksFor: { '@type': 'Organization', name: JOB.name, url: JOB.href },
        alumniOf: {
          '@type': 'CollegeOrUniversity',
          name: SCHOOL.name,
          url: SCHOOL.href
        },
        award: AWARDS.map(({ name, detail }) => `${name} ${detail}`),
        knowsAbout: SITE.topics,
        sameAs: LINKS.filter((link) => profiles.includes(link.id)).map(
          (link) => link.href
        )
      }
    ]
  }
}

export function head(page: Page, picture: string, base = origin()): string {
  if (page !== 'home') {
    return `<title>${escape(`Not found · ${SITE.name}`)}</title>
    <meta name="robots" content="noindex" />`
  }
  const handle = LINKS.find((link) => link.id === 'x')?.handle ?? ''
  const image = `${base}/${PICTURE.file}?v=${picture}`
  const properties = {
    'og:type': 'profile',
    'profile:first_name': 'Grant',
    'profile:last_name': 'Burry',
    'profile:username': handle.slice(1),
    'og:site_name': SITE.name,
    'og:locale': 'en_US',
    'og:url': `${base}/`,
    'og:title': SITE.name,
    'og:description': SITE.summary,
    'og:image': image,
    'og:image:secure_url': image,
    'og:image:type': 'image/jpeg',
    'og:image:width': PICTURE.width,
    'og:image:height': PICTURE.height,
    'og:image:alt': PICTURE.alt
  }
  const names = {
    description: SITE.summary,
    author: SITE.name,
    robots: 'index, follow, max-image-preview:large, max-snippet:-1',
    'twitter:card': 'summary_large_image',
    'twitter:site': handle,
    'twitter:creator': handle,
    'twitter:title': SITE.name,
    'twitter:description': SITE.summary,
    'twitter:image': image,
    'twitter:image:alt': PICTURE.alt
  }
  const tags = (key: string, all: Record<string, string | number>) =>
    Object.entries(all).map(
      ([name, value]) =>
        `<meta ${key}="${name}" content="${escape(String(value))}" />`
    )
  return [
    `<title>${escape(SITE.name)}</title>`,
    `<link rel="canonical" href="${SITE.url}/" />`,
    ...tags('name', names),
    ...tags('property', properties),
    // Nothing in a script may look like the end of it.
    `<script type="application/ld+json">${JSON.stringify(graph(image)).replaceAll('<', '\\u003c')}</script>`
  ].join('\n    ')
}

/** Changes with the picture, because link previews are cached by address. */
async function fingerprint(root: string) {
  const file = Bun.file(join(root, 'public', PICTURE.file))
  return Bun.hash(await file.bytes()).toString(36)
}

const PAGES = [
  { file: 'index.html', page: 'home' },
  { file: '404.html', page: 'not-found' }
] as const

function send(response: ServerResponse, status: number, html: string) {
  response.statusCode = status
  response.setHeader('Content-Type', 'text/html')
  response.end(html)
}

export function fillPage(
  template: string,
  page: Page,
  meta: string,
  html: string
): string {
  return template
    .replace('<!--meta-->', () => meta)
    .replace('data-page="home"', () => `data-page="${page}"`)
    .replace('<!--app-->', () => html)
}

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

/** What the dev server renders. The build leaves the last one out. */
const ROUTES: Record<string, Page> = {
  '/': 'home',
  '/open-graph': 'open-graph'
}

const FILES: Record<string, string> = {
  'key.asc': PGP_KEY,
  'robots.txt': `User-agent: *\nAllow: /\n\nSitemap: ${SITE.url}/sitemap.xml\n`,
  'sitemap.xml': sitemap,
  'manifest.webmanifest': JSON.stringify(manifest, undefined, 2)
}

/** Renders every page to static HTML, in the dev server as well as the build. */
export function prerender(): Plugin {
  return {
    name: 'prerender',

    config: () => ({
      appType: 'mpa',
      environments: {
        ssr: {
          build: {
            outDir: SERVER_OUT,
            emptyOutDir: true,
            copyPublicDir: false,
            rolldownOptions: { input: `.${SERVER_ENTRY}` }
          }
        }
      },
      builder: {
        async buildApp(builder) {
          const { client, ssr } = builder.environments
          if (!client || !ssr) throw new Error('Missing build environment')
          await builder.build(client)
          await builder.build(ssr)

          const { root } = builder.config
          const dist = join(root, client.config.build.outDir)
          const entry = join(root, SERVER_OUT, 'entry-server.js')
          const { render } = (await import(pathToFileURL(entry).href)) as {
            render: Render
          }
          const template = await Bun.file(join(dist, 'index.html')).text()
          const picture = await fingerprint(root)
          for (const { file, page } of PAGES) {
            const meta = head(page, picture)
            const html = fillPage(template, page, meta, await render(page))
            await Bun.write(join(dist, file), html)
          }

          const worker = await Bun.build({
            entrypoints: [join(root, 'worker/sw.ts')],
            minify: true,
            define: { VERSION: JSON.stringify(Bun.hash(template).toString(36)) }
          })
          const [script] = worker.outputs
          if (script) await Bun.write(join(dist, 'sw.js'), script)
          await rm(join(root, SERVER_OUT), { recursive: true })
        }
      }
    }),

    // The headline is on screen before the stylesheet asks for its fonts.
    transformIndexHtml(_html, { bundle }) {
      return Object.keys(bundle ?? {})
        .filter((file) =>
          /\/(chakra-petch-latin-600|geist-mono-latin-wght)-normal/.test(file)
        )
        .map((file) => ({
          tag: 'link',
          attrs: {
            rel: 'preload',
            href: `/${file}`,
            as: 'font',
            type: 'font/woff2',
            crossorigin: true
          },
          injectTo: 'head-prepend' as const
        }))
    },

    generateBundle() {
      if (this.environment.name !== 'client') return
      for (const [fileName, source] of Object.entries(FILES)) {
        this.emitFile({ type: 'asset', fileName, source })
      }
    },

    configurePreviewServer(server) {
      const { root, build } = server.config
      return () => {
        server.middlewares.use((request, response, next) => {
          // Vite has already turned / into /index.html, and serves it next.
          if (request.url?.startsWith('/index.html')) return next()
          Bun.file(join(root, build.outDir, '404.html'))
            .text()
            .then((html) => send(response, 404, html), next)
        })
      }
    },

    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const source = FILES[request.url?.slice(1) ?? '']
        if (source === undefined) return next()
        response.end(source)
      })

      async function page(url: string) {
        const page = ROUTES[new URL(url, SITE.url).pathname] ?? 'not-found'
        const source = await Bun.file(
          join(server.config.root, 'index.html')
        ).text()
        const template = await server.transformIndexHtml('/', source)
        const { render } = (await server.ssrLoadModule(SERVER_ENTRY)) as {
          render: Render
        }
        const meta = head(page, await fingerprint(server.config.root))
        const html = fillPage(template, page, meta, await render(page))
        return { status: page === 'not-found' ? 404 : 200, html }
      }

      return () => {
        server.middlewares.use((request, response, next) => {
          page(request.originalUrl ?? '/').then(
            ({ status, html }) => send(response, status, html),
            next
          )
        })
      }
    }
  }
}
