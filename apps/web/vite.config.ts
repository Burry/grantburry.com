import { join } from 'node:path'

import tailwindcss from '@tailwindcss/vite'
import { wgslVitePlugin } from '@vgpu/wgsl/loader-vite'
import { defineConfig } from 'vite'

import { prerender } from './build/prerender.ts'
import { worker } from './build/worker.ts'

export default defineConfig({
  plugins: [
    wgslVitePlugin({ minify: true }),
    tailwindcss(),
    prerender(),
    worker()
  ],
  resolve: { alias: { '@': join(import.meta.dirname, 'src') } },
  build: {
    // Inlined fonts would hold up the styles, also for those who don't need them.
    assetsInlineLimit: (file) => (file.endsWith('.woff2') ? false : undefined)
  },
  server: { port: 3000 },
  preview: { port: 3000 }
})
