import { join } from 'node:path'

import tailwindcss from '@tailwindcss/vite'
import { wgslVitePlugin } from '@vgpu/wgsl/loader-vite'
import { defineConfig } from 'vite'

import { prerender } from './build/prerender.ts'

export default defineConfig({
  plugins: [wgslVitePlugin({ minify: true }), tailwindcss(), prerender()],
  resolve: { alias: { '@': join(import.meta.dirname, 'src') } },
  server: { port: 3000 },
  preview: { port: 3000 }
})
