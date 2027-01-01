import { rm } from 'node:fs/promises'
import type { ServerResponse } from 'node:http'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import type { Plugin } from 'vite'

import type { Page } from '../src/app.tsx'
import { PGP_KEY } from '../src/content/pgp-key.ts'
import { SITE } from '../src/content/site.ts'

type Render = (page: Page) => Promise<string>

const SERVER_ENTRY = '/src/entry-server.tsx'
const SERVER_OUT = 'dist/.server'

const HOME = { file: 'index.html', page: 'home', title: SITE.name } as const
const NOT_FOUND = {
  file: '404.html',
  page: 'not-found',
  title: `Not found · ${SITE.name}`
} as const

function send(response: ServerResponse, status: number, html: string) {
  response.statusCode = status
  response.setHeader('Content-Type', 'text/html')
  response.end(html)
}

export function fillPage(
  template: string,
  page: Page,
  title: string,
  html: string
): string {
  const filled = template
    .replace(/<title>.*?<\/title>/, () => `<title>${title}</title>`)
    .replace('data-page="home"', () => `data-page="${page}"`)
    .replace('<!--app-->', () => html)
  return page === 'home'
    ? filled
    : filled.replace(
        /<link rel="canonical"[^>]*>/,
        () => '<meta name="robots" content="noindex" />'
      )
}

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITE.url}/</loc></url>
</urlset>
`

const manifest = {
  name: SITE.name,
  short_name: SITE.name,
  description: SITE.description,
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
          for (const { file, page, title } of [HOME, NOT_FOUND]) {
            const html = fillPage(template, page, title, await render(page))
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
        const found = new URL(url, SITE.url).pathname === '/'
        const { page, title } = found ? HOME : NOT_FOUND
        const source = await Bun.file(
          join(server.config.root, 'index.html')
        ).text()
        const template = await server.transformIndexHtml('/', source)
        const { render } = (await server.ssrLoadModule(SERVER_ENTRY)) as {
          render: Render
        }
        const html = fillPage(template, page, title, await render(page))
        return { status: found ? 200 : 404, html }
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
