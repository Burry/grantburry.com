// The Blood site without its islands. Run `build.ts` first.
import { cp } from 'node:fs/promises'
import { join } from 'node:path'

const from = join(import.meta.dirname, '../dist')
const to = join(import.meta.dirname, 'dist')
const vite = Bun.spawn(['bun', '--bun', 'vite', 'build', import.meta.dirname], {
  stdout: 'ignore'
})
if (await vite.exited) throw new Error('Vite failed')
const manifest = (await Bun.file(join(to, '.vite/manifest.json')).json()) as {
  'main.ts': { file: string }
}
await cp(from, to, {
  recursive: true,
  force: false,
  filter: (path) => !/blood-|\.wasm$|main-|scene-|numbers-|\.vite/.test(path)
})
for (const page of ['index.html', '404.html']) {
  const html = await Bun.file(join(from, page)).text()
  await Bun.write(
    join(to, page),
    html
      .replaceAll(/ data-bw-[\w-]+="[^"]*"/g, '')
      .replaceAll(/<link[^>]*\.wasm[^>]*>/g, '')
      .replaceAll(/<script[^>]*blood-boot[^>]*><\/script>/g, '')
      .replace(/\/assets\/main-[\w-]+\.js/g, `/${manifest['main.ts'].file}`)
  )
}
