import { join } from 'node:path'

const root = import.meta.dirname
const env = {
  ...process.env,
  PATH: `${process.env.HOME}/.blood/bin:${process.env.PATH}`
}

async function run(...command: string[]) {
  const start = performance.now()
  const child = Bun.spawn(command, {
    cwd: root,
    env,
    stdout: 'inherit',
    stderr: 'inherit'
  })
  if (await child.exited) throw new Error(`Failed: ${command.join(' ')}`)
  console.warn(
    `${command.slice(0, 3).join(' ')}: ${Math.round(performance.now() - start)} ms`
  )
}

const wasm = (entry: string, name: string) =>
  run(
    'blood',
    'build',
    entry,
    '-o',
    `target/${name}.wasm`,
    '--emit',
    'cdylib',
    '--target',
    'wasm32-unknown-unknown',
    '--opt',
    'z',
    '--lto',
    'full'
  )

// Vite needs the scene, and the generator needs everything.
await Promise.all([
  wasm('scene.scene_frame', 'scene').then(() =>
    run('bun', '--bun', 'vite', 'build', 'web')
  ),
  wasm('page.bw_call', 'page'),
  run('blood', 'build', 'site.main', '-o', 'target/site')
])
await run('target/site')

const html = await Bun.file(join(root, 'dist/index.html')).text()
const worker = await Bun.build({
  entrypoints: [join(root, '../web/worker/sw.ts')],
  minify: true,
  define: { VERSION: JSON.stringify(Bun.hash(html).toString(36)) }
})
const [script] = worker.outputs
if (script) await Bun.write(join(root, 'dist/sw.js'), script)
