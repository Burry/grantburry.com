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
      // They only keep a slow simulator from finishing the page.
      if (/\.(mp4|avif|webp|jpg|png)$/u.test(pathname)) return new Response(null, { status: 404 })
      const file = Bun.file(dir + (pathname === '/' ? '/index.html' : pathname))
      if (!(await file.exists())) return new Response(null, { status: 404 })
      if (pathname !== '/') return new Response(file)
      const html = (await file.text()).replace('<head>', () => `<head>${probe}`)
      return new Response(html, { headers: { 'content-type': 'text/html' } })
    }
  })
}
