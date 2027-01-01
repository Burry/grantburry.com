import { expect, test } from 'bun:test'

import { ARTISTS, SETS } from '@/content/music'
import { PGP_FINGERPRINT, PGP_KEY } from '@/content/pgp-key'
import { ATLASES } from '@/content/places'
import { SHOTS } from '@/content/shots'
import {
  ARTICLE,
  AWARDS,
  JOB,
  JOBS,
  LINKS,
  PROJECTS,
  RECOVERY,
  SCHOOL,
  SECTIONS,
  SITE
} from '@/content/site'
import { STACK, toolsOf } from '@/content/stack'
import * as pages from '@/pages'

import { fill } from '../build/prerender'

const root = new URL('..', import.meta.url).pathname
const template = await Bun.file(`${root}/index.html`).text()

const parse = (html: string) =>
  new DOMParser().parseFromString(html, 'text/html')
const open = async (page: pages.Page) =>
  parse(await fill(template, pages, page, root))

const home = await open('home')
const attributes = (page: Document) =>
  Array.from(page.querySelectorAll('*')).flatMap((element) =>
    Array.from(element.attributes)
  )

test('the home page is complete without JavaScript', () => {
  expect(home.title).toBe('Grant Burry')
  expect(home.querySelectorAll('h1')).toHaveLength(1)
  expect(home.querySelector('h1')?.textContent).toContain('Grant Burry')
  const links = Array.from(home.querySelectorAll('a'), (link) =>
    link.getAttribute('href')
  )
  const all = [
    ...JOBS,
    ...PROJECTS,
    ...LINKS,
    ...SETS,
    ...ARTISTS,
    ARTICLE,
    RECOVERY,
    SCHOOL
  ]
  for (const { href } of all) if (href) expect(links).toContain(href)
  for (const { name, href } of [...JOBS, SCHOOL]) {
    const logo = home.querySelector(`#work svg[aria-label="${name}"]`)
    expect(logo?.querySelector('title')?.textContent).toBe(name)
    expect(logo?.closest('a')?.getAttribute('href')).toBe(href)
  }
  expect(home.querySelector('pre')?.textContent).toBe(PGP_KEY.trim())
})

test.each(['home', 'not-found', 'open-graph'] as const)(
  'nothing on %s refers to something that is not there',
  async (name) => {
    const page = await open(name)
    const all = attributes(page)
    const ids = all.filter(({ name }) => name === 'id').map((id) => id.value)
    expect(ids).toEqual([...new Set(ids)])

    const references = all.flatMap(({ name, value }) => {
      if (/^(aria-(controls|labelledby|describedby)|popovertarget)$/.test(name))
        return value.split(' ')
      if (name === 'href' && value.startsWith('#')) return [value.slice(1)]
      return Array.from(value.matchAll(/url\(#([^)]+)\)/g), ([, id = '']) => id)
    })
    for (const id of references) expect(ids).toContain(id)
  }
)

test('every tool in the stack has a block with a mark, and a description with a link', () => {
  const stack = home.querySelector('#stack')
  for (const shelf of STACK) {
    const tools = toolsOf(shelf)
    const list = stack?.querySelector(`ul[aria-label="${shelf.name}"]`)
    const blocks = Array.from(list?.querySelectorAll('button') ?? [])
    expect(blocks.map((block) => block.getAttribute('aria-label'))).toEqual(
      tools.map(({ name }) => name)
    )
    expect(blocks.every((block) => block.querySelector('svg path'))).toBe(true)
    for (const { name, href } of tools) {
      const text = stack?.querySelector(`a[href="${href}"]`)?.closest('article')
      expect(text?.textContent).toContain(name)
      expect(text?.querySelector(`[data-seat="${name}"]`)).not.toBeNull()
    }
    const details =
      'hub' in shelf ? [shelf.detail] : shelf.tools.map(({ detail }) => detail)
    for (const detail of details) expect(stack?.textContent).toContain(detail)
  }
})

test('every picture is described and keeps its space while loading', () => {
  const pictures = Array.from(home.querySelectorAll('img'))
  expect(pictures.length).toBeGreaterThan(0)
  for (const picture of pictures) {
    expect(picture.getAttribute('alt')).toEndWith('.')
    expect(picture.getAttribute('loading')).toBe('lazy')
    expect(Number(picture.getAttribute('width'))).toBeGreaterThan(0)
    expect(Number(picture.getAttribute('height'))).toBeGreaterThan(0)
  }
})

test('recordings play by themselves, over a picture', () => {
  const recordings = Array.from(home.querySelectorAll('video'))
  const clips = Object.values(SHOTS).filter((shot) => 'clip' in shot)
  expect(recordings).toHaveLength(clips.length)
  for (const recording of recordings) {
    for (const name of ['autoplay', 'muted', 'loop', 'playsinline'])
      expect(recording.hasAttribute(name), name).toBe(true)
    expect(recording.hasAttribute('controls')).toBe(false)
    expect(recording.dataset.clip).toEndWith('.mp4')
    expect(recording.parentElement?.querySelector('picture')).not.toBeNull()
  }
})

test('the bright copy of a mark covers all of it', () => {
  const lit = Array.from(home.querySelectorAll('svg image'))
  expect(lit.length).toBeGreaterThan(40)
  for (const image of lit) {
    const value = (name: string) => Number(image.getAttribute(name))
    const view = image.closest('svg')?.getAttribute('viewBox') ?? ''
    const [x = 0, y = 0, width = 0, height = 0] = view.split(' ').map(Number)
    expect(value('x')).toBeLessThan(x)
    expect(value('y')).toBeLessThan(y)
    expect(value('x') + value('width')).toBeGreaterThan(x + width)
    expect(value('y') + value('height')).toBeGreaterThan(y + height)
  }
})

test('the work of a company is in the card of that company', () => {
  const cards = Array.from(home.querySelectorAll('#work article'))
  const cardOf = (text: string) =>
    cards.filter((card) => card.textContent?.includes(text))
  expect(cards).toHaveLength(JOBS.length)
  for (const { detail } of [...JOBS, ARTICLE, RECOVERY])
    expect(cardOf(detail)).toHaveLength(1)
  expect(cardOf(ARTICLE.detail)).toEqual(cardOf(JOB.detail))
  const fireblocks = JOBS.find(({ name }) => name === 'Fireblocks')
  expect(cardOf(RECOVERY.detail)).toEqual(cardOf(fireblocks?.detail ?? ''))
})

test('the longer lists are in alphabetical order', () => {
  const [, traveled, skied] = ATLASES.map(({ places }) => places)
  for (const list of [ARTISTS, traveled, skied]) {
    const names = list?.map(({ name }) => name)
    const sorted = names?.toSorted((a, b) => a.localeCompare(b, 'en'))
    expect(names).toEqual(sorted)
  }
})

test('every place is in the list of its map, and has a name on the globe', () => {
  const globe = home.querySelectorAll('[data-globe] [data-place]')
  expect(Array.from(globe, (label) => label.textContent)).toEqual(
    ATLASES.flatMap(({ places }) => places).map(({ name }) => name)
  )
  for (const { id, places } of ATLASES) {
    const list = home.querySelectorAll(`#${id} li`)
    expect(Array.from(list, (item) => item.textContent)).toEqual(
      places.map(({ name }) => name)
    )
  }
})

test('the page has every section, in the order of the menu', () => {
  const ids = Array.from(
    home.querySelectorAll('main section[id]'),
    ({ id }) => id
  )
  const menu: string[] = SECTIONS.map(({ id }) => id)
  expect(ids.filter((id) => menu.includes(id))).toEqual(menu)
})

test('every award has a trophy with a description', () => {
  const awards = Array.from(home.querySelectorAll('#awards li'))
  expect(awards.map((award) => award.querySelector('h3')?.textContent)).toEqual(
    AWARDS.map(({ name, detail }) => `${name} ${detail}`)
  )
  for (const award of awards)
    expect(award.querySelector('svg')?.getAttribute('aria-label')).toBeTruthy()
})

test('a link to the site unfolds into its picture', async () => {
  const meta = (name: string) =>
    home
      .querySelector(`meta[property="${name}"], meta[name="${name}"]`)
      ?.getAttribute('content')
  expect(meta('og:title')).toBe(SITE.name)
  expect(meta('og:description')).toBe(SITE.summary)
  expect(meta('description')).toBe(SITE.summary)
  expect(meta('og:url')).toBe(`${SITE.url}/`)
  expect(meta('og:image')).toStartWith(`${SITE.url}/open-graph.jpg?v=`)
  expect(meta('og:image:alt')).toContain(SITE.description)
  expect(meta('og:type')).toBe('profile')
  expect(meta('og:site_name')).toBe(SITE.name)
  expect(meta('twitter:card')).toBe('summary_large_image')
  expect(meta('twitter:image')).toBe(meta('og:image'))
  expect(meta('twitter:image:alt')).toBe(meta('og:image:alt'))
  expect(meta('robots')).not.toContain('noindex')
  expect(home.querySelector('link[rel=canonical]')?.getAttribute('href')).toBe(
    `${SITE.url}/`
  )

  const picture = new Bun.Image(`${root}/public/${pages.PICTURE.file}`)
  const { width, height } = await picture.metadata()
  expect([width, height].map(String)).toEqual([
    meta('og:image:width') ?? '',
    meta('og:image:height') ?? ''
  ])
})

test('a preview points to its own copy of the picture', () => {
  const origin = 'https://preview.example.com'
  const { head } = pages.render('home', { origin, picture: 'v1' })
  const page = parse(head)
  const image = page.querySelector('meta[property="og:image"]')
  expect(image?.getAttribute('content')).toBe(`${origin}/open-graph.jpg?v=v1`)
  expect(page.querySelector('link[rel=canonical]')?.getAttribute('href')).toBe(
    `${SITE.url}/`
  )
})

test('search engines can tell who this is', () => {
  const script = home.querySelector('script[type="application/ld+json"]')
  const data = JSON.parse(script?.textContent ?? '') as {
    '@graph': Record<string, unknown>[]
  }
  const person = data['@graph'].find((item) => item['@type'] === 'Person')
  expect(person).toMatchObject({
    name: SITE.name,
    worksFor: { name: JOB.name },
    alumniOf: { name: SCHOOL.name }
  })
  expect(person?.award).toHaveLength(AWARDS.length)
  expect(person?.sameAs).toContain(SITE.profile)
  // Neither is on the page either.
  expect(Object.keys(person ?? {})).not.toContain('address')
  expect(Object.keys(person ?? {})).not.toContain('jobTitle')
})

test('the 404 page leads home, and stays out of search results', async () => {
  const page = await open('not-found')
  expect(page.title).toBe('Not found · Grant Burry')
  expect(page.querySelectorAll('h1')).toHaveLength(1)
  const links = Array.from(page.querySelectorAll('a'), (link) =>
    link.getAttribute('href')
  )
  expect(links).toContain('/')
  expect(links).toContain('/#work')
  expect(page.querySelector('link[rel=canonical]')).toBeNull()
  expect(page.querySelector('meta[name=robots]')?.getAttribute('content')).toBe(
    'noindex'
  )
})

test('the fingerprint belongs to the published key', () => {
  const body = PGP_KEY.split('\n\n')[1]?.split('\n=')[0] ?? ''
  const key = Buffer.from(body, 'base64')
  // A version 4 fingerprint is the SHA-1 of the first packet, header included.
  const packet = key.subarray(0, 3 + key.readUInt16BE(1))
  const hash = new Bun.CryptoHasher('sha1').update(packet).digest('hex')
  expect(key[0]).toBe(0x99)
  expect(hash.toUpperCase()).toBe(PGP_FINGERPRINT)
})
