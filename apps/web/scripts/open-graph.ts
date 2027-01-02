import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { createServer } from 'vite'

// Photographs the /open-graph page, which is made of the site's own components,
// in a headless Chrome. Run it after changing the hero. Where there is no GPU,
// only chrome-headless-shell puts the scene in its screenshots.
const WIDTH = 1200
const HEIGHT = 630
const OUT = join(import.meta.dirname, '../public/open-graph.jpg')
const PATIENCE = 30_000
/** Flat black compresses to half of this, and the scene to twice as much. */
const SMALLEST = 80_000

const CHROME =
  process.env['BUN_CHROME_PATH'] ??
  Bun.which('chrome-headless-shell') ??
  Bun.which('google-chrome') ??
  Bun.which('chromium') ??
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

const FLAGS = [
  '--headless',
  '--no-first-run',
  '--hide-scrollbars',
  '--force-prefers-reduced-motion',
  '--enable-unsafe-webgpu'
]

// Most Linux machines that run this have no GPU, and no user to sandbox.
const LINUX_FLAGS = [
  '--no-sandbox',
  '--enable-features=Vulkan',
  '--use-angle=swiftshader',
  '--use-vulkan=swiftshader',
  '--use-webgpu-adapter=swiftshader',
  '--disable-vulkan-surface',
  '--ignore-gpu-blocklist'
]

/**
 * Resolves once the fonts are in and the scene has drawn over the flat logo.
 * With motion off it draws a single frame, which a screenshot can miss, so this
 * keeps asking for the same one again.
 */
const READY = `new Promise((resolve) => {
  const redraw = () => {
    dispatchEvent(new Event('resize'))
    requestAnimationFrame(redraw)
  }
  const check = () => {
    if (!('gpu' in document.documentElement.dataset)) return setTimeout(check, 100)
    redraw()
    document.fonts.ready.then(() => setTimeout(() => resolve(true), 1500))
  }
  check()
})`

function within<T>(promise: Promise<T>, failure: string): Promise<T> {
  const late = Bun.sleep(PATIENCE).then(() => {
    throw new Error(failure)
  })
  return Promise.race([promise, late])
}

/** Bun would start Chrome without a GPU, which the scene cannot draw on. */
async function startChrome(profile: string) {
  const flags = process.platform === 'linux' ? LINUX_FLAGS : []
  const chrome = Bun.spawn(
    [
      CHROME,
      ...FLAGS,
      ...flags,
      '--remote-debugging-port=0',
      `--user-data-dir=${profile}`,
      'about:blank'
    ],
    { stdout: 'ignore', stderr: 'ignore' }
  )
  const note = Bun.file(join(profile, 'DevToolsActivePort'))
  const address = async () => {
    while (!(await note.exists())) await Bun.sleep(50)
    const text = await note.text()
    const [port, path] = text.split('\n')
    return `ws://127.0.0.1:${port}${path}`
  }
  const url = await within(address(), `Chrome never started: ${CHROME}`)
  return { chrome, url }
}

const profile = await mkdtemp(join(tmpdir(), 'open-graph-'))
const [server, { chrome, url }] = await Promise.all([
  createServer({
    root: join(import.meta.dirname, '..'),
    logLevel: 'warn',
    server: { port: 4310 }
  }).then((created) => created.listen()),
  startChrome(profile)
])

try {
  const view = new Bun.WebView({
    width: WIDTH,
    height: HEIGHT,
    backend: { type: 'chrome', url }
  })
  await view.navigate('about:blank')
  await view.cdp('Emulation.setDeviceMetricsOverride', {
    width: WIDTH,
    height: HEIGHT,
    deviceScaleFactor: 2,
    mobile: false
  })
  // Software GPUs are slow but draw the same picture on every machine.
  const software = process.platform === 'linux' ? '?software' : ''
  await view.navigate(
    `${server.resolvedUrls?.local[0] ?? ''}open-graph${software}`
  )
  await within(view.evaluate(READY), 'The scene never drew its first frame.')
  const photo = await view.screenshot({ format: 'png' })
  view.close()
  const picture = await new Bun.Image(photo)
    .resize(WIDTH, HEIGHT)
    .jpeg({ quality: 92, progressive: true })
    .bytes()
  if (picture.length < SMALLEST)
    throw new Error('The scene is missing. Try chrome-headless-shell.')

  await Bun.write(OUT, picture)
} finally {
  await server.close()
  chrome.kill()
  await chrome.exited
  await rm(profile, { recursive: true, force: true })
}
// oxlint-disable-next-line unicorn/no-process-exit -- The browser view keeps it running.
process.exit()
