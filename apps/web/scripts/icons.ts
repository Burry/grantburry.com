import { join } from 'node:path'
import { deflateSync } from 'node:zlib'

import { frame, init, target } from 'vgpu/node'

import { packBars } from '@/scene/bars'
import { createScene, type View } from '@/scene/scene'
import { expand } from '@/wordmark/expand'
import { GLYPH_HEIGHT, LOGO_WIDTH } from '@/wordmark/letters'

// Draws the gb as the scene shows it, on black, for home screens and launchers,
// and the favicon for browsers that can’t show `icon.svg`. Run it after changing
// the letters or how they look.
const PUBLIC = join(import.meta.dirname, '../public')
const CANVAS = 2048
/** Where the middle of the fronts goes, which leaves room for the sides. */
const MIDDLE = { x: 0.4875, y: 0.502 }
const RED = [255, 0, 0, 255] as const
/** The favicon on its 16 pixels. The same as `icon.svg`. */
const TINY = [
  '',
  '',
  '',
  '.........##',
  '.........##',
  '########.#######',
  '########.#######',
  '##....##.##...##',
  '########.#######',
  '########.#######',
  '......##',
  '....####',
  '....####'
]

function toPng(pixels: Uint8Array, size: number) {
  const chunk = (type: string, data: Uint8Array) => {
    const body = Buffer.concat([Buffer.from(type), data])
    const [length, checksum] = [Buffer.alloc(4), Buffer.alloc(4)]
    length.writeUInt32BE(data.length)
    checksum.writeUInt32BE(Bun.hash.crc32(body))
    return Buffer.concat([length, body, checksum])
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(size, 0)
  header.writeUInt32BE(size, 4)
  header.set([8, 6], 8)
  const stride = size * 4
  // Every row starts with the filter it uses, and zero is none.
  const rows = Buffer.alloc((stride + 1) * size)
  for (let y = 0; y < size; y += 1) {
    const row = pixels.subarray(y * stride, (y + 1) * stride)
    rows.set(row, y * (stride + 1) + 1)
  }
  return Buffer.concat([
    Buffer.from('\u{89}PNG\r\n\u{1A}\n', 'latin1'),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(rows)),
    chunk('IEND', new Uint8Array())
  ])
}

function tiny(size: number) {
  const pixels = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; i += 1) {
    const [x, y] = [i % size, Math.floor(i / size)].map((at) =>
      Math.floor((at * 16) / size)
    ) as [number, number]
    if (TINY[y]?.[x] === '#') pixels.set(RED, i * 4)
  }
  return toPng(pixels, size)
}

/** A list of where each picture is, and then the pictures. */
function toIco(pictures: ReadonlyMap<number, Uint8Array>) {
  const list = Buffer.alloc(6 + 16 * pictures.size)
  list.writeUInt16LE(1, 2)
  list.writeUInt16LE(pictures.size, 4)
  let offset = list.length
  for (const [index, [size, { length }]] of [...pictures].entries()) {
    const at = 6 + 16 * index
    list.set([size, size], at)
    list.writeUInt16LE(1, at + 4)
    list.writeUInt16LE(32, at + 6)
    list.writeUInt32LE(length, at + 8)
    list.writeUInt32LE(offset, at + 12)
    offset += length
  }
  return Buffer.concat([list, ...pictures.values()])
}

const gpu = await init()
const scene = createScene(gpu)
const canvas = target(gpu, {
  size: [CANVAS, CANVAS],
  format: 'rgba8unorm',
  depth: true,
  msaa: 4
})
await scene.compile(target(gpu, { size: [1, 1], format: 'rgba8unorm' }), canvas)

/** The letters are as wide as `width`, where 1 is the whole icon. */
async function render(width: number) {
  const scale = (CANVAS * width) / LOGO_WIDTH
  // Seen from the lower right, as in the corner of the page.
  const view: View = {
    time: 0,
    width: CANVAS,
    height: CANVAS,
    eye: { x: CANVAS * 1.1, y: CANVAS * 1.1, z: CANVAS * 2 },
    brightness: 1,
    pointer: { x: 0, y: 0, pull: 0 },
    energy: 0,
    travel: 0,
    twist: 0,
    pulse: { x: 0, y: 0, z: 0, age: 9, color: [1, 0, 0] },
    peak: 1
  }
  const crop = { x: 0, y: 0, width: CANVAS, height: CANVAS, density: 1 }
  const bars = packBars(expand(0, false), {
    x: CANVAS * MIDDLE.x - (LOGO_WIDTH / 2) * scale,
    y: CANVAS * MIDDLE.y - (GLYPH_HEIGHT / 2) * scale,
    scale
  })
  frame(gpu, (current) => {
    scene.wordmark(current, canvas, { view, crop, bars })
  })
  const pixels = await canvas.color.read({ mipLevel: 0, region: 'all' })
  // The glow has no alpha. Icons are too small for it, and Apple adds its own.
  for (let i = 0; i < pixels.length; i += 4) {
    if ((pixels[i + 3] ?? 0) < 128) pixels.fill(0, i, i + 3)
    pixels[i + 3] = 255
  }
  return toPng(pixels, CANVAS)
}

const save = (picture: Uint8Array, size: number, name: string) =>
  new Bun.Image(picture)
    .resize(size, size)
    .png({ palette: true, colors: 128, compressionLevel: 9 })
    .write(join(PUBLIC, name))

// Apple’s grid has eight columns and rows, and a circle that is 80% as wide as
// the icon. The letters reach from the first line to the last, hang from the
// third, end at the sixth, and stay inside the circle.
const icon = await render(0.725)
// Launchers may cut off everything outside of the same circle, so these letters
// keep their distance from it.
const maskable = await render(0.6)
const favicons = new Map([16, 32, 48].map((size) => [size, tiny(size)]))

await Promise.all([
  save(icon, 180, 'apple-touch-icon.png'),
  save(icon, 192, 'icon-192.png'),
  save(icon, 512, 'icon-512.png'),
  save(maskable, 512, 'icon-maskable-512.png'),
  Bun.write(join(PUBLIC, 'favicon.ico'), toIco(favicons))
])
gpu.dispose()
