;(() => {
  const query = new URLSearchParams(location.search)
  const log = (...what) =>
    void fetch('/log', { method: 'POST', keepalive: true, body: what.map((one) => (typeof one === 'string' ? one : JSON.stringify(one))).join(' ') })
  addEventListener('error', (event) => log('error', event.message, event.filename, String(event.lineno)))
  const off = query.has('off')
  if (off) Object.defineProperty(navigator, 'gpu', { value: undefined })
  let flown = null
  let sent = 0
  if (!off && window.GPUQueue) {
    const write = GPUQueue.prototype.writeBuffer
    GPUQueue.prototype.writeBuffer = function (buffer, at, data, ...rest) {
      const bytes = ArrayBuffer.isView(data) ? data.byteLength : data.byteLength
      if (bytes === 65536 || bytes === 112) {
        const f = new Float32Array(ArrayBuffer.isView(data) ? data.buffer : data, data.byteOffset ?? 0, 28)
        if (f[3] >= 12) { flown = f[16] - 360 - (f[3] - 12) * 26; sent += 1 }
      }
      return write.call(this, buffer, at, data, ...rest)
    }
  }
  let down = 0
  addEventListener('touchstart', () => (down = 1), { passive: true, capture: true })
  for (const name of ['touchend', 'touchcancel']) addEventListener(name, () => (down = 0), { passive: true, capture: true })
  const counts = { resize: 0, root: 0, style: 0, canvas: 0 }
  addEventListener('resize', () => (counts.resize += 1))
  const extra = { clip: '.corridor-page{overflow:visible!important}', anchor: '*{overflow-anchor:none!important}', fixed: '.corridor{position:fixed!important;inset:0 0 auto!important;margin:0!important}', plain: '', layer: '.corridor{will-change:transform}', timeline: '@keyframes still { to { transform: translateY(100000px) } } [data-reach] .corridor { position: absolute !important; inset: 0 var(--reach-x) auto !important; margin: 0 !important; animation: still linear both; animation-timeline: scroll(root); animation-range: 0px 100000px }' }
  addEventListener('DOMContentLoaded', () => {
    const sheet = document.createElement('style')
    sheet.textContent = `${extra[query.get('v') ?? 'plain'] ?? ''}
      ${query.has('bare') ? 'main *, header *, footer * { visibility: hidden !important }' : ''}
      ${query.has('lines') ? '.corridor canvas { opacity: 1 !important; background: linear-gradient(#fff,#fff) center/100% 6px no-repeat, linear-gradient(#f00,#f00) center/6px 100% no-repeat, #036 !important }' : ''}
      #insets { position: absolute; visibility: hidden; top: 0; padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left) }`
    document.head.append(sheet)
    const insets = document.createElement('div')
    insets.id = 'insets'
    document.body.append(insets)
  })
  addEventListener('load', () => setTimeout(() => {
    const root = document.documentElement
    const corridor = document.querySelector('.corridor')
    const dock = document.querySelector('.dock')
    const insets = document.querySelector('#insets')
    const logo = document.querySelector('[data-wordmark], [data-logo]')
    const places = document.querySelector('#places') ?? document.querySelector('main > section:last-of-type')
    const slab = document.querySelector('.slab [data-side]') ?? document.querySelector('.slab')
    new MutationObserver((all) => (counts.root += all.length)).observe(root, { attributes: true })
    new MutationObserver((all) => (counts.style += all.length)).observe(document.body, { attributes: true, subtree: true, attributeFilter: ['style', 'class', 'hidden'] })
    const round = (value) => Math.round(value * 10) / 10
    let rows = []
    let last = ''
    let touched = 0
    const names = ['ms', 'flush', 'scrollY', 'inner', 'client', 'vv', 'vvTop', 'corridor', 'tall', 'dockGap', 'envT', 'envB', 'page', 'logo', 'places', 'resize', 'root', 'style', 'down', 'flown', 'sent', 'busy', 'raf']
    let busy = 0
    let before = 0
    const look = (now) => {
      requestAnimationFrame(look)
      const raf = Math.round(now - before)
      before = now
      // Runs once this frame has been laid out and painted.
      const channel = new MessageChannel()
      channel.port1.onmessage = () => { busy = Math.round(performance.now() - now); channel.port1.close() }
      channel.port2.postMessage(0)
      const start = performance.now()
      const box = corridor.getBoundingClientRect()
      const flush = performance.now() - start
      const style = getComputedStyle(insets)
      const view = window.visualViewport
      const row = [round(scrollY), innerHeight, root.clientHeight, round(view.height), round(view.offsetTop), round(box.top), round(box.height), round(innerHeight - dock.getBoundingClientRect().bottom), Number.parseFloat(style.paddingTop), Number.parseFloat(style.paddingBottom), root.scrollHeight, round(logo.getBoundingClientRect().top + scrollY), round(places.getBoundingClientRect().top + scrollY), counts.resize, counts.root, counts.style, down, flown === null ? null : round(flown)]
      const text = String(row)
      if (text === last) return
      last = text
      touched = now
      rows.push([Math.round(now), Math.round(flush * 100) / 100, ...row, sent, busy, raf])
      if (rows.length >= 120) send()
    }
    const send = () => { if (rows.length) log('rows', rows); rows = [] }
    setInterval(() => { if (performance.now() - touched > 700) send() }, 500)
    requestAnimationFrame(look)
    log('names', names)
    void (async () => {
      const adapter = await navigator.gpu?.requestAdapter()
      log('gpu', { has: !!navigator.gpu, adapter: !!adapter, fallback: adapter?.info?.isFallbackAdapter, vendor: adapter?.info?.vendor, scene: 'gpu' in root.dataset, hdr: matchMedia('(dynamic-range: high)').matches, sent, canvas: document.querySelector('[data-grid]')?.width })
    })()
    log('page', { agent: navigator.userAgent, client: [root.clientWidth, root.clientHeight], inner: [innerWidth, innerHeight], screen: [screen.width, screen.height], ratio: devicePixelRatio, scroll: [root.scrollWidth, root.scrollHeight], data: { ...root.dataset }, style: corridor.parentElement.getAttribute('style'), sticky: getComputedStyle(corridor).position, anchor: CSS.supports('overflow-anchor', 'none'), search: location.search, lvh: corridor.offsetHeight })
  }, 2500))
})()
