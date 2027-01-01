import { join } from 'node:path'

import { wgslVitePlugin } from '@vgpu/wgsl/loader-vite'
import { defineConfig } from 'vite'

export default defineConfig({
  root: import.meta.dirname,
  plugins: [wgslVitePlugin({ minify: true })],
  resolve: { alias: { '@': join(import.meta.dirname, '../../web/src') } },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    manifest: true,
    rolldownOptions: { input: join(import.meta.dirname, 'main.ts') }
  }
})
