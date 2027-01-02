import { describe, expect, test } from 'bun:test'
import { join } from 'node:path'

import { files } from '@/pages/files'

interface Icon {
  src: string
  sizes: string
  purpose?: string
}

const PUBLIC = join(import.meta.dirname, '../public')
const open = (path: string) => Bun.file(join(PUBLIC, path))
const page = await Bun.file(join(PUBLIC, '../index.html')).text()
const manifest = JSON.parse(files['manifest.webmanifest'] ?? '') as {
  display: string
  icons: Icon[]
}

describe('icons', () => {
  test('every icon is there, in the size that it says', async () => {
    for (const { src, sizes } of manifest.icons) {
      if (sizes === 'any') {
        expect(await open(src).text()).toContain('<svg')
        continue
      }
      const { width, height } = await open(src).image().metadata()
      expect(`${width}x${height}`).toBe(sizes)
    }
    expect(await open('apple-touch-icon.png').image().metadata()).toMatchObject(
      { width: 180, height: 180 }
    )
    for (const [, path = ''] of page.matchAll(
      /rel="[\w-]*icon" href="(.+?)"/gu
    ))
      expect(await open(path).exists()).toBe(true)
  })

  test('there is one for every purpose', () => {
    const purposes = new Set(manifest.icons.map(({ purpose }) => purpose))
    expect(purposes).toEqual(new Set([undefined, 'maskable', 'monochrome']))
  })

  test('home screens get black corners instead of see-through ones', async () => {
    for (const name of ['apple-touch-icon', 'icon-512', 'icon-maskable-512']) {
      const bytes = await open(`${name}.png`).bytes()
      expect(Buffer.from(bytes).includes('tRNS')).toBe(false)
    }
  })

  test('the favicon follows the colours of the browser', async () => {
    const icon = await open('icon.svg').text()
    expect(icon).toContain('path { fill: #000 }')
    expect(icon).toContain(
      '@media (prefers-color-scheme: dark) { path { fill: #fff } }'
    )
  })

  test('the site is not an app to install', () => {
    expect(manifest.display).toBe('browser')
  })
})
