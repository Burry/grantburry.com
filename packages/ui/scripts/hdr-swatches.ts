import { deflateSync } from 'node:zlib'

import { HDR_PEAK } from '../src/lib/hdr'

// Writes flat PNG swatches tagged BT.2020 PQ through a cICP chunk, so their
// pixels carry absolute brightness instead of a share of SDR white.
const SDR_WHITE_NITS = 203

export const SWATCHES = {
  white: [1, 1, 1],
  red: [1, 0, 0]
} as const

const SRGB_TO_BT2020 = [
  [0.6274, 0.3293, 0.0433],
  [0.0691, 0.9195, 0.0114],
  [0.0164, 0.088, 0.8956]
] as const

export function pq(nits: number): number {
  const y = (nits / 10_000) ** 0.1593017578125
  return ((0.8359375 + 18.8515625 * y) / (1 + 18.6875 * y)) ** 78.84375
}

function chunk(type: string, data: Uint8Array): Buffer {
  const out = Buffer.alloc(12 + data.length)
  out.writeUInt32BE(data.length)
  out.write(type, 4, 'latin1')
  out.set(data, 8)
  out.writeUInt32BE(
    Bun.hash.crc32(out.subarray(4, 8 + data.length)),
    8 + data.length
  )
  return out
}

export function swatch(
  color: readonly [number, number, number],
  times: number
): Buffer {
  const pixel = Buffer.alloc(6)
  for (const [index, row] of SRGB_TO_BT2020.entries()) {
    const linear = row.reduce((sum, k, i) => sum + k * (color[i] ?? 0), 0)
    const code = pq(linear * times * SDR_WHITE_NITS)
    pixel.writeUInt16BE(Math.round(code * 65_535), index * 2)
  }
  const size = 2
  const line = Buffer.concat([Buffer.from([0]), pixel, pixel])
  const header = Buffer.alloc(13)
  header.writeUInt32BE(size)
  header.writeUInt32BE(size, 4)
  header.set([16, 2, 0, 0, 0], 8)
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('cICP', new Uint8Array([9, 16, 0, 1])),
    chunk('IDAT', deflateSync(Buffer.concat([line, line]))),
    chunk('IEND', new Uint8Array())
  ])
}

if (import.meta.main) {
  for (const [name, color] of Object.entries(SWATCHES)) {
    const file = new URL(`../src/assets/hdr-${name}.png`, import.meta.url)
    await Bun.write(file, swatch(color, HDR_PEAK))
  }
}
