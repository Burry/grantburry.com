/* eslint-disable no-console, @typescript-eslint/unbound-method, @typescript-eslint/no-base-to-string -- It wraps both on purpose, and is temporary. */
// Serves the build with a script that reports what Safari says about the GPU.
const dir = `${import.meta.dir}/../dist`
const probe = `<script>(${function probe() {
  const from = performance.now()
  const who = /iPhone/.test(navigator.userAgent) ? 'phone' : 'mac'
  const log = (...what: unknown[]) =>
    void fetch('/log', {
      method: 'POST',
      keepalive: true,
      body: `${who} ${Math.round(performance.now() - from)} ${what
        .map((one) =>
          one instanceof Error
            ? `${one.name}: ${one.message} ${one.stack ?? ''}`
            : typeof one === 'object'
              ? JSON.stringify(one)
              : String(one)
        )
        .join(' ')}`
    })
  Object.assign(globalThis, { report: log })
  // An iPhone has an HDR display, and a virtual one doesn't.
  if (location.search.includes('hdr')) {
    const ask = window.matchMedia.bind(window)
    window.matchMedia = (query) =>
      ask(query.includes('dynamic-range') ? 'all' : query)
  }
  for (const level of ['warn', 'error', 'info'] as const) {
    const before = console[level]
    console[level] = (...what: unknown[]) => {
      log(`console.${level}`, ...what)
      before.apply(console, what)
    }
  }
  window.addEventListener('error', (event) =>
    log('error', event.message, event.filename, event.lineno)
  )
  window.addEventListener('unhandledrejection', (event) =>
    log('rejection', event.reason)
  )
  log(
    navigator.userAgent,
    innerWidth,
    innerHeight,
    devicePixelRatio,
    location.search
  )
  log(
    'hdr',
    matchMedia('(dynamic-range: high)').matches,
    'reduced',
    matchMedia('(prefers-reduced-motion: reduce)').matches
  )
  if (!navigator.gpu) return log('no navigator.gpu')
  let devices = 0
  const ask = GPUAdapter.prototype.requestDevice
  GPUAdapter.prototype.requestDevice = async function (...args) {
    const device = await ask.apply(this, args)
    const name = `device ${++devices}`
    const info = this.info
    log(
      name,
      info.vendor,
      info.architecture,
      info.description,
      [...this.features].join()
    )
    device.addEventListener('uncapturederror', ({ error }) =>
      log(name, 'uncaptured', error.constructor.name, error.message)
    )
    void device.lost.then(({ reason, message }) =>
      log(name, 'lost', reason, message)
    )
    const modules = device.createShaderModule.bind(device)
    device.createShaderModule = (options) => {
      const module = modules(options)
      void module.getCompilationInfo().then(({ messages }) => {
        for (const { type, message, lineNum } of messages)
          log(name, 'shader', options.label, type, lineNum, message)
      })
      return module
    }
    const pipelines = device.createRenderPipelineAsync.bind(device)
    device.createRenderPipelineAsync = async (options) => {
      const start = performance.now()
      try {
        const pipeline = await pipelines(options)
        log(
          name,
          'pipeline',
          options.label,
          'took',
          Math.round(performance.now() - start)
        )
        return pipeline
      } catch (error) {
        log(name, 'pipeline failed', options.label, error)
        throw error
      }
    }
    return device
  }
  const look = (when: string) => {
    const stage = document.querySelector<HTMLElement>('[data-globe]')
    const canvas = stage?.querySelector('canvas')
    const box = stage?.getBoundingClientRect()
    log(when, {
      hidden: stage?.hidden,
      drawn: stage?.hasAttribute('data-drawn'),
      names: stage?.querySelectorAll('[data-shown]').length,
      stage: box && [box.x, box.y, box.width, box.height].map(Math.round),
      canvas: canvas && [
        canvas.width,
        canvas.height,
        getComputedStyle(canvas).opacity
      ],
      page: [
        scrollX,
        scrollY,
        document.documentElement.scrollWidth,
        document.documentElement.scrollHeight
      ],
      root: Object.keys(document.documentElement.dataset).join()
    })
  }
  addEventListener('load', () => {
    look('loaded')
    setTimeout(() => {
      document
        .querySelector('#places')
        ?.scrollIntoView({ behavior: 'instant', block: 'start' })
      for (const after of [1, 3, 6, 10, 15])
        setTimeout(look, after * 1000, `after ${after} s`)
    }, 6000)
  })
}.toString()})()</script>`

Bun.serve({
  port: Number(process.env.PORT ?? 4100),
  async fetch(request) {
    const { pathname } = new URL(request.url)
    if (pathname === '/log') {
      await Bun.write(Bun.stdout, `${await request.text()}\n`)
      return new Response()
    }
    const file = Bun.file(dir + (pathname === '/' ? '/index.html' : pathname))
    if (!(await file.exists())) return new Response(null, { status: 404 })
    if (pathname === '/')
      return new Response(
        (await file.text()).replace('<head>', () => `<head>${probe}`),
        {
          headers: { 'content-type': 'text/html' }
        }
      )
    const range = /bytes=(\d*)-(\d*)/.exec(request.headers.get('range') ?? '')
    if (!range) return new Response(file)
    const start = Number(range[1] || 0)
    const end = range[2] ? Number(range[2]) : file.size - 1
    return new Response(file.slice(start, end + 1), {
      status: 206,
      headers: {
        'content-range': `bytes ${start}-${end}/${file.size}`,
        'accept-ranges': 'bytes'
      }
    })
  }
})
