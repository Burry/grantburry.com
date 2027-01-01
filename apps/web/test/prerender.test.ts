import { expect, test } from 'bun:test'

import { PGP_FINGERPRINT, PGP_KEY } from '@/content/pgp-key'
import {
  ARTICLE,
  JOBS,
  LINKS,
  PREVIOUS_JOBS,
  PROJECTS,
  RECOVERY,
  SCHOOL
} from '@/content/site'
import { STACK } from '@/content/stack'
import { render } from '@/entry-server'

import { fillPage } from '../build/prerender'

const template = await Bun.file(
  new URL('../index.html', import.meta.url)
).text()

function open(html: string) {
  return new DOMParser().parseFromString(html, 'text/html')
}

test('the home page is complete without JavaScript', async () => {
  const html = fillPage(template, 'home', 'Grant Burry', await render('home'))
  const page = open(html)
  expect(page.title).toBe('Grant Burry')
  expect(page.querySelectorAll('h1')).toHaveLength(1)
  expect(page.querySelector('h1')?.textContent).toContain('Grant Burry')
  const links = Array.from(page.querySelectorAll('a'))
  const all = [
    ...JOBS,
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
  for (const { name, href } of [...JOBS, ...PREVIOUS_JOBS, SCHOOL]) {
    const logo = page.querySelector(`a[href="${href}"] svg[role=img]`)
    expect(logo?.getAttribute('aria-label')).toBe(name)
    expect(logo?.querySelector('title')?.textContent).toBe(name)
  }
  expect(page.querySelector('pre')?.textContent).toBe(PGP_KEY.trim())
})

test('every tool in the stack has a mark, a link and a full row', async () => {
  const page = open(await render('home'))
  for (const { name, tools } of STACK) {
    const shelf = page.querySelector(`#stack ul[aria-label="${name}"]`)
    const links = Array.from(shelf?.querySelectorAll('a') ?? [])
    expect(links.map((link) => link.getAttribute('href'))).toEqual(
      tools.map((tool) => tool.href)
    )
    expect(links.every((link) => link.querySelector('svg path'))).toBe(true)
    expect(links.length % 6, name).toBe(0)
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

test('the 404 page stays out of search results', async () => {
  const html = fillPage(
    template,
    'not-found',
    'Gone',
    await render('not-found')
  )
  const page = open(html)
  expect(page.title).toBe('Gone')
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
