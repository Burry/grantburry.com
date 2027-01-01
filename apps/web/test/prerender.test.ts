import { expect, test } from 'bun:test'

import { PGP_FINGERPRINT, PGP_KEY } from '@/content/pgp-key'
import {
  ARTICLE,
  AWARDS,
  JOB,
  LINKS,
  PREVIOUS_JOBS,
  PROJECTS,
  RECOVERY,
  SCHOOL,
  SITE
} from '@/content/site'
import { STACK } from '@/content/stack'
import { render } from '@/entry-server'

import { fillPage, head } from '../build/prerender'

const template = await Bun.file(
  new URL('../index.html', import.meta.url)
).text()

function open(html: string) {
  return new DOMParser().parseFromString(html, 'text/html')
}

test('the home page is complete without JavaScript', async () => {
  const html = fillPage(
    template,
    'home',
    head('home', 'v1'),
    await render('home')
  )
  const page = open(html)
  expect(page.title).toBe('Grant Burry')
  expect(page.querySelectorAll('h1')).toHaveLength(1)
  expect(page.querySelector('h1')?.textContent).toContain('Grant Burry')
  const links = Array.from(page.querySelectorAll('a'))
  const all = [
    JOB,
    ...PREVIOUS_JOBS,
    ...PROJECTS,
    ...LINKS,
    ARTICLE,
    RECOVERY,
    SCHOOL
  ]
  for (const { href } of all.filter((item) => item.href)) {
    expect(links.some((a) => a.getAttribute('href') === href)).toBe(true)
  }
  for (const { name, href } of [JOB, ...PREVIOUS_JOBS, SCHOOL]) {
    const logo = page.querySelector(`#work svg[aria-label="${name}"]`)
    expect(logo?.querySelector('title')?.textContent).toBe(name)
    expect(logo?.closest('a')?.getAttribute('href')).toBe(href)
  }
  expect(page.querySelector('pre')?.textContent).toBe(PGP_KEY.trim())
})

test('every tool in the stack has a block with a mark, and a description with a link', async () => {
  const page = open(await render('home'))
  const stack = page.querySelector('#stack')
  for (const shelf of STACK) {
    const graph = 'hub' in shelf
    const tools = graph ? [shelf.hub, ...shelf.agents] : shelf.tools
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
    for (const detail of graph
      ? [shelf.detail]
      : shelf.tools.map((tool) => tool.detail))
      expect(stack?.textContent).toContain(detail)
  }
})

test('every screenshot is described and keeps its space while loading', async () => {
  const page = open(await render('home'))
  const shots = Array.from(page.querySelectorAll('img'))
  expect(shots.length).toBeGreaterThan(0)
  for (const shot of shots) {
    expect(shot.getAttribute('alt')).toBeTruthy()
    expect(shot.getAttribute('loading')).toBe('lazy')
    expect(Number(shot.getAttribute('width'))).toBeGreaterThan(0)
    expect(Number(shot.getAttribute('height'))).toBeGreaterThan(0)
  }
})

test('every in-page link has a target', async () => {
  const page = open(await render('home'))
  for (const link of page.querySelectorAll('a[href^="#"]')) {
    const id = link.getAttribute('href')?.slice(1) ?? ''
    expect(page.getElementById(id), `#${id}`).not.toBeNull()
  }
})

test('a link to the site unfolds into its picture', async () => {
  const origin = 'https://preview.example.com'
  const page = open(fillPage(template, 'home', head('home', 'v1', origin), ''))
  const meta = (name: string) =>
    page
      .querySelector(`meta[property="${name}"], meta[name="${name}"]`)
      ?.getAttribute('content')
  expect(meta('og:title')).toBe(SITE.name)
  expect(meta('og:description')).toBe(SITE.summary)
  expect(meta('description')).toBe(SITE.summary)
  expect(meta('og:url')).toBe(`${origin}/`)
  expect(meta('og:image')).toBe(`${origin}/open-graph.jpg?v=v1`)
  expect(meta('og:image:alt')).toContain(SITE.description)
  expect(meta('og:type')).toBe('profile')
  expect(meta('og:site_name')).toBe(SITE.name)
  expect(meta('twitter:card')).toBe('summary_large_image')
  expect(meta('twitter:image')).toBe(meta('og:image'))
  expect(meta('twitter:image:alt')).toBe(meta('og:image:alt'))
  expect(meta('robots')).not.toContain('noindex')
  expect(page.querySelector('link[rel=canonical]')?.getAttribute('href')).toBe(
    `${SITE.url}/`
  )

  const file = new URL('../public/open-graph.jpg', import.meta.url)
  const { width, height } = await new Bun.Image(file.pathname).metadata()
  expect([width, height].map(String)).toEqual([
    meta('og:image:width') ?? '',
    meta('og:image:height') ?? ''
  ])
})

test('search engines can tell who this is', () => {
  const page = open(fillPage(template, 'home', head('home', 'v1'), ''))
  const script = page.querySelector('script[type="application/ld+json"]')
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
  expect(person?.sameAs).toContain('https://github.com/Burry')
  // Neither is on the page either.
  expect(Object.keys(person ?? {})).not.toContain('address')
  expect(Object.keys(person ?? {})).not.toContain('jobTitle')
})

test('every award has a trophy with a description', async () => {
  const page = open(await render('home'))
  const awards = Array.from(page.querySelectorAll('#awards li'))
  expect(awards.map((award) => award.querySelector('h3')?.textContent)).toEqual(
    AWARDS.map(({ name, detail }) => `${name} ${detail}`)
  )
  for (const award of awards) {
    expect(award.querySelector('svg')?.getAttribute('aria-label')).toBeTruthy()
  }
})

test('the 404 page stays out of search results', async () => {
  const html = fillPage(
    template,
    'not-found',
    head('not-found', 'v1'),
    await render('not-found')
  )
  const page = open(html)
  expect(page.title).toBe('Not found · Grant Burry')
  expect(page.getElementById('root')?.dataset.page).toBe('not-found')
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
