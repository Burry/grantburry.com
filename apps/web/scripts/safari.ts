/* eslint-disable no-console, @typescript-eslint/unbound-method, @typescript-eslint/no-base-to-string -- It wraps both on purpose, and is temporary. */
// Serves the build with a script that reports what Safari says about the GPU.
const dir = process.env.DIST ?? `${import.meta.dir}/../dist`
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
  // Nothing but two lines on the corridor, to see whether they stay in place.
  if (location.search.includes('pattern')) {
    Object.defineProperty(navigator, 'gpu', { value: undefined })
    const sheet = new CSSStyleSheet()
    sheet.replaceSync(`
      body * { visibility: hidden !important }
      .corridor, .corridor-page, .corridor canvas { visibility: visible !important }
      .corridor canvas {
        opacity: 1 !important;
        background: linear-gradient(#fff, #fff) center / 100% 6px no-repeat,
          linear-gradient(#f00, #f00) center / 6px 100% no-repeat, #036 !important;
      }`)
    document.adoptedStyleSheets = [sheet]
    // How far the corridor is from the top of the screen, in every frame.
    const tops: number[] = []
    const follow = () => {
      const end = document.documentElement.scrollHeight - innerHeight
      if (scrollY > 0 && scrollY < end)
        tops.push(
          Math.round(
            document.querySelector('.corridor')!.getBoundingClientRect().top
          )
        )
      requestAnimationFrame(follow)
    }
    requestAnimationFrame(follow)
    addEventListener('scrollend', () => {
      if (tops.length === 0) return
      const off = tops.filter((top) => Math.abs(top) > 1).length
      log('corridor', {
        frames: tops.length,
        off,
        from: Math.min(...tops),
        to: Math.max(...tops),
        at: [scrollX, Math.round(scrollY)]
      })
      tops.length = 0
    })
    let widest = 0
    addEventListener('scroll', () => {
      if (Math.abs(scrollX) <= widest) return
      widest = Math.abs(scrollX)
      log('sideways', scrollX)
    })
    addEventListener('resize', () =>
      log('resize', innerWidth, innerHeight, scrollX, Math.round(scrollY))
    )
    addEventListener('load', () =>
      setTimeout(
        () =>
          log(
            'page',
            document.documentElement.clientWidth,
            innerHeight,
            document.documentElement.scrollWidth,
            screen.width,
            screen.height,
            document
              .querySelector('.corridor')
              ?.parentElement?.getAttribute('style'),
            Object.keys(document.documentElement.dataset).join()
          ),
        2000
      )
    )
    return
  }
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
  /** How bright the middle of the globe is, as this page can read it. */
  const light = (canvas: HTMLCanvasElement | null | undefined) => {
    if (!canvas) return
    const small = new OffscreenCanvas(32, 32)
    const context = small.getContext('2d')
    try {
      context?.drawImage(canvas, 0, 0, 32, 32)
    } catch (error) {
      return String(error)
    }
    const data = Array.from(context?.getImageData(0, 0, 32, 32).data ?? [])
    return Math.round(data.reduce((sum, value) => sum + value, 0) / 4096)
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
        getComputedStyle(canvas).opacity,
        light(canvas)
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
    if (!location.search.includes('globe')) return
    let times = 0
    const again = setInterval(() => {
      look('now')
      if (++times > 20) clearInterval(again)
    }, 3000)
    setTimeout(() => {
      document
        .querySelector('#places')
        ?.scrollIntoView({ behavior: 'instant', block: 'start' })
    }, 6000)
  })
}.toString()})()</script>`

/** The page that was asked for last is there, with what it should show. */
let ready = false
const port = Number(process.env.PORT ?? 4100)
const tell = (now: boolean) => {
  ready = now
  return Bun.write(`/tmp/ready-${port}`, now ? 'yes' : 'no')
}

Bun.serve({
  port,
  async fetch(request) {
    const { pathname } = new URL(request.url)
    if (pathname === '/log') {
      const text = await request.text()
      if (/ page |"drawn":true/.test(text)) await tell(true)
      await Bun.write(Bun.stdout, `${process.env.NAME ?? ''} ${text}\n`)
      return new Response()
    }
    if (pathname === '/ready')
      return new Response(null, { status: ready ? 200 : 503 })
    if (pathname === '/') await tell(false)
    // They only keep a slow simulator from finishing the page.
    if (/\.(mp4|avif|webp|jpg|png)$/.test(pathname))
      return new Response(null, { status: 404 })
    if (pathname === '/plain')
      return new Response(
        '<body style="background:#063;color:#fff"><h1>Plain',
        {
          headers: { 'content-type': 'text/html' }
        }
      )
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
