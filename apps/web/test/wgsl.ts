import { prepareShader } from '@vgpu/wgsl/prepare'
import { resolveShader } from '@vgpu/wgsl/runtime'
import { plugin } from 'bun'

// Resolves .wgsl imports for `bun test` the way the Vite plugin does for the app.
plugin({
  name: 'wgsl',
  setup(build) {
    build.onLoad({ filter: /\.wgsl$/ }, async ({ path }) => {
      const { wgsl } = await resolveShader({ entry: path, validate: false })
      return { exports: { default: prepareShader(wgsl) }, loader: 'object' }
    })
  }
})
