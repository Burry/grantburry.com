// Serves two builds with the probe in them, and writes down what it says.
import { appendFileSync } from 'node:fs'
const probe = `<script>${await Bun.file(`${import.meta.dir}/probe.js`).text()}</script>`
const [log = '', ...dirs] = process.argv.slice(2)
for (const [index, dir] of dirs.entries()) {
  Bun.serve({
    port: 4100 + index,
    async fetch(request) {
      const { pathname } = new URL(request.url)
      if (pathname === '/log') {
        appendFileSync(log, `${index} ${await request.text()}\n`)
        return new Response()
      }
      // They only keep a slow simulator busy.
      if (/\.mp4$/u.test(pathname)) return new Response(null, { status: 404 })
      if (pathname === '/blank') {
        const blank = `<!doctype html><html><head>${probe}<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><style>body{margin:0;height:13700px;background:repeating-linear-gradient(#000 0 200px,#222 200px 400px)}.dock{position:fixed;bottom:8px;left:12px;right:12px;height:55px;background:#900}</style></head><body><div><div class="corridor"></div></div><div data-logo style="height:40px"></div><div id="places"></div><div class="dock"></div></body></html>`
        return new Response(blank, { headers: { 'content-type': 'text/html' } })
      }
      const file = Bun.file(dir + (pathname === '/' ? '/index.html' : pathname))
      if (!(await file.exists())) return new Response(null, { status: 404 })
      if (pathname !== '/') return new Response(file)
      const html = (await file.text()).replace('<head>', () => `<head>${probe}`)
      return new Response(html, { headers: { 'content-type': 'text/html' } })
    }
  })
}
