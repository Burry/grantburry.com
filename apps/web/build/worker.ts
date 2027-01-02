import { join } from 'node:path'

import { createApi, createContext, main } from '@serwist/vite'
import type { Plugin } from 'vite'

/** The script, styles and fonts that a page can't start without. */
const assetsOf = (html: string) =>
  Array.from(
    html.matchAll(/(?:href|src)="\/(assets\/[^"]+\.(?:js|css|woff2))"/gu),
    ([, path = '']) => path
  )

/**
 * Builds the service worker with Serwist. Its own plugin does that as soon as
 * the browser's files are there, which is before `prerender` writes the pages.
 */
export function worker(): Plugin[] {
  const context = createContext(
    {
      swSrc: 'worker/sw.ts',
      swDest: 'sw.js',
      globDirectory: 'dist',
      injectionPoint: 'MANIFEST',
      rollupFormat: 'iife'
    },
    undefined
  )
  const api = createApi(context)
  return [
    main(context, api),
    {
      name: 'worker',
      buildApp: {
        order: 'post',
        async handler() {
          const { injectManifest } = context.options
          const page = join(injectManifest.globDirectory, 'index.html')
          const html = await Bun.file(page).text()
          injectManifest.globPatterns = ['index.html', ...assetsOf(html)]
          await api.generateSW()
        }
      }
    }
  ]
}
