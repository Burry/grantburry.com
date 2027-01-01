import { join } from 'node:path'

import tailwindcss from '@tailwindcss/vite'
import { wgslVitePlugin } from '@vgpu/wgsl/loader-vite'
import { defineConfig } from 'vite'

// What Blood has no tools for: styles, shaders and packages from npm. The pages
// themselves come from `site`, which finds these files in the manifest.
export default defineConfig({
  root: import.meta.dirname,
  publicDir: '../../web/public',
  plugins: [wgslVitePlugin({ minify: true }), tailwindcss()],
  resolve: { alias: { '@': join(import.meta.dirname, '../../web/src') } },
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    manifest: true,
    rolldownOptions: {
      input: [
        join(import.meta.dirname, 'main.ts'),
        join(import.meta.dirname, 'app.css')
      ]
    }
  }
})
