import { cp } from 'node:fs/promises'
import type { ServerResponse } from 'node:http'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import type { Plugin } from 'vite'

import type * as Pages from '../src/pages/index.tsx'

const ENTRY = '/src/pages/index.tsx'
/** Outside of what gets deployed. */
const SERVER_OUT = 'node_modules/.prerender'

const BUILT: Record<string, Pages.Page> = {
  'index.html': 'home',
  '404.html': 'not-found'
}
/** The dev server also has the page that `scripts/open-graph.ts` needs. */
const SERVED: Record<string, Pages.Page> = {
  '/': 'home',
  '/open-graph': 'open-graph'
}

/** Previews have to name themselves, or their picture would not exist yet. */
function origin() {
  const { VERCEL_ENV, VERCEL_BRANCH_URL, VERCEL_URL } = process.env
  const host = VERCEL_BRANCH_URL ?? VERCEL_URL
  return VERCEL_ENV === 'preview' && host ? `https://${host}` : undefined
}

/** Fills the two holes that `index.html` has for a page. */
export async function fill(
  template: string,
  { render, PICTURE, SITE }: typeof Pages,
  page: Pages.Page,
  root: string
) {
  const file = await Bun.file(join(root, 'public', PICTURE.file)).bytes()
  const { head, body } = render(page, {
    origin: origin() ?? SITE.url,
    // Link previews are cached by address, so it changes with the picture.
    picture: Bun.hash(file).toString(36)
  })
  let html = template
  for (const [hole, content] of Object.entries({ head, body })) {
    const parts = html.split(`<!--${hole}-->`)
    if (parts.length !== 2)
      throw new Error(`index.html needs one hole for the ${hole}`)
    html = parts.join(content)
  }
  return html
}

/** The script, styles and fonts that a page asks for by itself. */
const assetsOf = (html: string) =>
  Array.from(
    html.matchAll(/(?:href|src)="(\/assets\/[^"]+)"/gu),
    ([, path = '']) => path
  )

function send(response: ServerResponse, status: number, html: string) {
  response.statusCode = status
  response.setHeader('Content-Type', 'text/html')
  response.end(html)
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
            // Only the pages know about the pictures and recordings in them.
            emitAssets: true,
            rolldownOptions: { input: { pages: `.${ENTRY}` } }
          }
        }
      },
      builder: {
        async buildApp(builder) {
          const { client, ssr } = builder.environments
          if (!client || !ssr) throw new Error('Missing build environment')
          await Promise.all([builder.build(client), builder.build(ssr)])

          const { root } = builder.config
          const dist = join(root, client.config.build.outDir)
          const server = join(root, SERVER_OUT)
          const pages = (await import(
            pathToFileURL(join(server, 'pages.js')).href
          )) as typeof Pages
          const template = await Bun.file(join(dist, 'index.html')).text()
          const worker = await Bun.build({
            entrypoints: [join(root, 'worker/sw.ts')],
            minify: true,
            define: {
              VERSION: JSON.stringify(Bun.hash(template).toString(36)),
              ASSETS: JSON.stringify(assetsOf(template))
            }
          })
          await Promise.all([
            cp(join(server, 'assets'), join(dist, 'assets'), {
              recursive: true
            }),
            ...worker.outputs.map((script) =>
              Bun.write(join(dist, 'sw.js'), script)
            ),
            ...Object.entries(pages.files).map(([name, text]) =>
              Bun.write(join(dist, name), text)
            ),
            ...Object.entries(BUILT).map(async ([name, page]) =>
              Bun.write(
                join(dist, name),
                await fill(template, pages, page, root)
              )
            )
          ])
        }
      }
    }),

    // The headline is on screen before the stylesheet asks for its fonts.
    transformIndexHtml(_html, { bundle }) {
      return Object.keys(bundle ?? {})
        .filter((file) =>
          /\/(chakra-petch-latin-600|geist-mono-latin-wght)-normal/u.test(file)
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

    // Nothing in the browser can patch a page that came from the server.
    hotUpdate({ server, modules }) {
      if (this.environment.name === 'ssr' && modules.length > 0)
        server.environments.client.hot.send({ type: 'full-reload' })
    },

    configureServer(server) {
      const load = () => server.ssrLoadModule(ENTRY) as Promise<typeof Pages>

      async function answer(url: string, response: ServerResponse) {
        const pages = await load()
        const { root } = server.config
        const path = new URL(url, pages.SITE.url).pathname
        const file = pages.files[path.slice(1)]
        if (file !== undefined) {
          response.end(file)
          return
        }
        const page = SERVED[path] ?? 'not-found'
        const source = await Bun.file(join(root, 'index.html')).text()
        const template = await server.transformIndexHtml(path, source)
        send(
          response,
          page === 'not-found' ? 404 : 200,
          await fill(template, pages, page, root)
        )
      }

      return () => {
        server.middlewares.use((request, response, next) => {
          answer(request.originalUrl ?? '/', response).catch(next)
        })
      }
    },

    configurePreviewServer(server) {
      const { root, build } = server.config
      return () => {
        server.middlewares.use((request, response, next) => {
          // Vite has already turned / into /index.html, and serves it next.
          if (request.url?.startsWith('/index.html')) {
            next()
            return
          }
          const answer = async () => {
            const page = Bun.file(join(root, build.outDir, '404.html'))
            send(response, 404, await page.text())
          }
          answer().catch(next)
        })
      }
    }
  }
}
