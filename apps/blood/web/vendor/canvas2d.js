// From https://github.com/anomalyco/blood-web at 3d09b9d, MIT License, Copyright (c) 2026 Anomaly.
// blood-canvas2d.js — dependency-free BWC2 v1 Canvas 2D command buffer applier.
// Matches pkg/web/canvas2d.blood byte-for-byte. Registered on window.__bw_caps.canvas2d.
const MAGIC = 0x32435742 // "BWC2" LE
const dec = new TextDecoder('utf-8')
const CAPS = ['butt', 'round', 'square']
const JOINS = ['miter', 'round', 'bevel']
const ALIGNS = ['left', 'center', 'right']
const BASELINES = ['alphabetic', 'top', 'middle', 'bottom']
const offscreen = new WeakMap()

function roundRect(c, x, y, w, h, r) {
  if (typeof c.roundRect === 'function') {
    c.roundRect(x, y, w, h, r)
    return
  }
  const rr = Math.min(r, w / 2, h / 2)
  c.moveTo(x + rr, y)
  c.arcTo(x + w, y, x + w, y + h, rr)
  c.arcTo(x + w, y + h, x, y + h, rr)
  c.arcTo(x, y + h, x, y, rr)
  c.arcTo(x, y, x + w, y, rr)
  c.closePath()
}

export function applyCanvas2d(canvas, bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  if (bytes.byteLength < 16 || dv.getUint32(0, true) !== MAGIC) {
    throw new Error('blood-canvas2d: bad BWC2 header')
  }
  const ver = dv.getUint16(4, true)
  if (ver !== 1) throw new Error(`blood-canvas2d: unsupported BWC2 v${ver}`)
  const opsLen = dv.getUint32(8, true)
  const dataLen = dv.getUint32(12, true)
  const opsEnd = 16 + opsLen
  if (opsEnd + dataLen > bytes.byteLength)
    throw new Error('blood-canvas2d: truncated frame')
  const data = bytes.subarray(opsEnd, opsEnd + dataLen)
  const str = (off, len) =>
    len === 0 ? '' : dec.decode(data.subarray(off, off + len))

  let p = 16
  const u = () => {
    let v = 0,
      s = 0,
      b
    do {
      b = bytes[p++]
      v |= (b & 127) << s
      s += 7
    } while (b & 128)
    return v >>> 0
  }
  const f = () => {
    const v = dv.getFloat32(p, true)
    p += 4
    return v
  }
  const u8 = () => bytes[p++]
  const sref = () => str(u(), u())

  const main = canvas
  let target = main
  let ctx = main.getContext('2d')
  let mainCtx = ctx
  let slots = null

  let count = 0
  while (p < opsEnd) {
    const op = bytes[p++]
    count++
    switch (op) {
      case 1: {
        // size(css_w, css_h, dpr)
        const cw = f(),
          ch = f(),
          dpr = f()
        const pw = Math.max(1, Math.round(cw * dpr))
        const ph = Math.max(1, Math.round(ch * dpr))
        if (target.width !== pw) target.width = pw
        if (target.height !== ph) target.height = ph
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        break
      }
      case 2:
        ctx.clearRect(f(), f(), f(), f())
        break
      case 3: {
        const x = f(),
          y = f(),
          w = f(),
          h = f()
        ctx.fillRect(x, y, w, h)
        break
      }
      case 4: {
        const x = f(),
          y = f(),
          w = f(),
          h = f()
        ctx.strokeRect(x, y, w, h)
        break
      }
      case 5:
        ctx.beginPath()
        break
      case 6:
        ctx.closePath()
        break
      case 7:
        ctx.moveTo(f(), f())
        break
      case 8:
        ctx.lineTo(f(), f())
        break
      case 9: {
        const cx = f(),
          cy = f(),
          x = f(),
          y = f()
        ctx.quadraticCurveTo(cx, cy, x, y)
        break
      }
      case 10: {
        const a = f(),
          b = f(),
          c = f(),
          d = f(),
          e = f(),
          g = f()
        ctx.bezierCurveTo(a, b, c, d, e, g)
        break
      }
      case 11: {
        const x = f(),
          y = f(),
          r = f(),
          s = f(),
          e = f(),
          ccw = u8() !== 0
        ctx.arc(x, y, r, s, e, ccw)
        break
      }
      case 12: {
        const x = f(),
          y = f(),
          rx = f(),
          ry = f(),
          rot = f(),
          s = f(),
          e = f(),
          ccw = u8() !== 0
        ctx.ellipse(x, y, rx, ry, rot, s, e, ccw)
        break
      }
      case 13: {
        const x = f(),
          y = f(),
          w = f(),
          h = f()
        ctx.rect(x, y, w, h)
        break
      }
      case 14: {
        const x = f(),
          y = f(),
          w = f(),
          h = f(),
          r = f()
        roundRect(ctx, x, y, w, h, r)
        break
      }
      case 15:
        ctx.fill()
        break
      case 16:
        ctx.stroke()
        break
      case 17:
        ctx.clip()
        break
      case 18:
        ctx.save()
        break
      case 19:
        ctx.restore()
        break
      case 20: {
        const x = f(),
          y = f()
        ctx.translate(x, y)
        break
      }
      case 21:
        ctx.rotate(f())
        break
      case 22: {
        const sx = f(),
          sy = f()
        ctx.scale(sx, sy)
        break
      }
      case 23: {
        const a = f(),
          b = f(),
          c = f(),
          d = f(),
          e = f(),
          g = f()
        ctx.setTransform(a, b, c, d, e, g)
        break
      }
      case 24:
        ctx.resetTransform()
        break
      case 25: {
        const r = u8(),
          g = u8(),
          b = u8(),
          a = f()
        ctx.fillStyle = `rgba(${r},${g},${b},${a})`
        break
      }
      case 26: {
        const r = u8(),
          g = u8(),
          b = u8(),
          a = f()
        ctx.strokeStyle = `rgba(${r},${g},${b},${a})`
        break
      }
      case 27:
        ctx.fillStyle = sref()
        break
      case 28:
        ctx.strokeStyle = sref()
        break
      case 29:
        ctx.lineWidth = f()
        break
      case 30:
        ctx.lineCap = CAPS[u8()] || 'butt'
        break
      case 31:
        ctx.lineJoin = JOINS[u8()] || 'miter'
        break
      case 32: {
        const a = f(),
          b = f()
        ctx.setLineDash(a === 0 && b === 0 ? [] : [a, b])
        break
      }
      case 33:
        ctx.globalAlpha = f()
        break
      case 34:
        ctx.globalCompositeOperation = sref()
        break
      case 35:
        ctx.font = sref()
        break
      case 36:
        ctx.textAlign = ALIGNS[u8()] || 'left'
        break
      case 37:
        ctx.textBaseline = BASELINES[u8()] || 'alphabetic'
        break
      case 38: {
        const t = sref(),
          x = f(),
          y = f()
        ctx.fillText(t, x, y)
        break
      }
      case 39: {
        const t = sref(),
          x = f(),
          y = f()
        ctx.strokeText(t, x, y)
        break
      }
      case 40: {
        ctx.shadowBlur = f()
        ctx.shadowOffsetX = f()
        ctx.shadowOffsetY = f()
        ctx.shadowColor = sref()
        break
      }
      case 41: {
        const x0 = f(),
          y0 = f(),
          x1 = f(),
          y1 = f(),
          c0 = sref(),
          c1 = sref()
        const g = ctx.createLinearGradient(x0, y0, x1, y1)
        g.addColorStop(0, c0)
        g.addColorStop(1, c1)
        ctx.fillStyle = g
        break
      }
      case 42: {
        const x0 = f(),
          y0 = f(),
          r0 = f(),
          x1 = f(),
          y1 = f(),
          r1 = f(),
          c0 = sref(),
          c1 = sref()
        const g = ctx.createRadialGradient(x0, y0, r0, x1, y1, r1)
        g.addColorStop(0, c0)
        g.addColorStop(1, c1)
        ctx.fillStyle = g
        break
      }
      case 43: {
        // put_rgba(x, y, w, h, rgba blob)
        const x = u(),
          y = u(),
          w = u(),
          h = u(),
          off = u(),
          len = u()
        if (w === 0 || h === 0) break
        const n = w * h * 4
        const px = new Uint8ClampedArray(n)
        px.set(data.subarray(off, off + Math.min(len, n)))
        let img
        if (typeof ImageData !== 'undefined') img = new ImageData(px, w, h)
        else {
          img = ctx.createImageData(w, h)
          img.data.set(px)
        }
        ctx.putImageData(img, x, y)
        break
      }
      case 44: {
        // offscreen_begin(slot, w, h)
        const slot = u(),
          w = Math.max(1, u()),
          h = Math.max(1, u())
        if (!slots) {
          slots = offscreen.get(main)
          if (!slots) {
            slots = new Map()
            offscreen.set(main, slots)
          }
        }
        let c = slots.get(slot)
        if (!c) {
          c = main.ownerDocument
            ? main.ownerDocument.createElement('canvas')
            : document.createElement('canvas')
          slots.set(slot, c)
        }
        if (c.width !== w) c.width = w
        if (c.height !== h) c.height = h
        target = c
        ctx = c.getContext('2d')
        break
      }
      case 45:
        target = main
        ctx = mainCtx
        break
      case 46: {
        // draw_offscreen(slot, dx, dy, dw, dh)
        const slot = u(),
          dx = f(),
          dy = f(),
          dw = f(),
          dh = f()
        if (!slots) slots = offscreen.get(main)
        const c = slots && slots.get(slot)
        if (c) ctx.drawImage(c, dx, dy, dw, dh)
        break
      }
      case 47: {
        // fill_rects_batch(count, 4 f32 each)
        const n = u()
        for (let i = 0; i < n; i++) {
          const x = f(),
            y = f(),
            w = f(),
            h = f()
          ctx.fillRect(x, y, w, h)
        }
        break
      }
      case 48: {
        // transform(a, b, c, d, e, f)
        const a = f(),
          b = f(),
          c = f(),
          d = f(),
          e = f(),
          g = f()
        ctx.transform(a, b, c, d, e, g)
        break
      }
      case 49: // linear_grad_stops(x0, y0, x1, y1, n, n*5 f32)
      case 54: {
        // linear_grad_stroke(x0, y0, x1, y1, n, n*5 f32)
        const x0 = f(),
          y0 = f(),
          x1 = f(),
          y1 = f()
        const n = u()
        const g = ctx.createLinearGradient(x0, y0, x1, y1)
        for (let i = 0; i < n; i++) {
          const t = f(),
            r = f(),
            gr = f(),
            bl = f(),
            a = f()
          const tt = Math.max(0, Math.min(1, t))
          const rr = Math.max(0, Math.min(255, Math.round(r)))
          const gg = Math.max(0, Math.min(255, Math.round(gr)))
          const bb = Math.max(0, Math.min(255, Math.round(bl)))
          const aa = Math.max(0, Math.min(1, a))
          g.addColorStop(tt, `rgba(${rr},${gg},${bb},${aa})`)
        }
        if (op === 54) ctx.strokeStyle = g
        else ctx.fillStyle = g
        break
      }
      case 50: {
        // radial_grad_stops(x0, y0, r0, x1, y1, r1, n, n*5 f32)
        const x0 = f(),
          y0 = f(),
          r0 = f(),
          x1 = f(),
          y1 = f(),
          r1 = f()
        const n = u()
        const g = ctx.createRadialGradient(
          x0,
          y0,
          Math.max(0, r0),
          x1,
          y1,
          Math.max(0, r1)
        )
        for (let i = 0; i < n; i++) {
          const t = f(),
            r = f(),
            gr = f(),
            bl = f(),
            a = f()
          const tt = Math.max(0, Math.min(1, t))
          const rr = Math.max(0, Math.min(255, Math.round(r)))
          const gg = Math.max(0, Math.min(255, Math.round(gr)))
          const bb = Math.max(0, Math.min(255, Math.round(bl)))
          const aa = Math.max(0, Math.min(1, a))
          g.addColorStop(tt, `rgba(${rr},${gg},${bb},${aa})`)
        }
        ctx.fillStyle = g
        break
      }
      case 51:
        ctx.imageSmoothingEnabled = u8() !== 0
        break
      case 52:
        ctx.filter = sref()
        break
      case 53: {
        // draw_offscreen_sub(slot, sx, sy, sw, sh, dx, dy, dw, dh)
        const slot = u(),
          sx = f(),
          sy = f(),
          sw = f(),
          sh = f(),
          dx = f(),
          dy = f(),
          dw = f(),
          dh = f()
        if (!slots) slots = offscreen.get(main)
        const c = slots && slots.get(slot)
        if (c) ctx.drawImage(c, sx, sy, sw, sh, dx, dy, dw, dh)
        break
      }
      default:
        throw new Error(`blood-canvas2d: unknown opcode ${op}`)
    }
  }
  return count
}

if (typeof window !== 'undefined')
  (window.__bw_caps ||= {}).canvas2d = applyCanvas2d
