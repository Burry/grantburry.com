import { expect, test } from 'bun:test'

import { pq, swatch } from '../scripts/hdr-swatches'

test('pq matches the reference points of SMPTE ST 2084', () => {
  expect(pq(10000)).toBeCloseTo(1, 5)
  expect(pq(100)).toBeCloseTo(0.508, 3)
  expect(pq(203)).toBeCloseTo(0.5807, 3)
})

test('swatches are tagged BT.2020 PQ', () => {
  const png = swatch([1, 1, 1], 4)
  const at = png.indexOf('cICP')
  expect(Array.from(png.subarray(at + 4, at + 8))).toEqual([9, 16, 0, 1])
})

test.each([
  ['white', [1, 1, 1], 4],
  ['red', [1, 0, 0], 3]
] as const)('the %s asset is up to date', async (name, color, times) => {
  const file = Bun.file(
    new URL(`../src/assets/hdr-${name}.png`, import.meta.url)
  )
  expect(Buffer.from(await file.bytes()).equals(swatch(color, times))).toBe(
    true
  )
})
