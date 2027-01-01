import { PGP_KEY } from '@/content/pgp-key'
import {
  ARTICLE,
  AWARDS,
  INTRO,
  JOB,
  LINKS,
  PREVIOUS_JOBS,
  PROJECTS,
  RECOVERY,
  SCHOOL,
  SITE
} from '@/content/site'
import { STACK } from '@/content/stack'

import { pad, wrap } from './ansi'

export const HOME = '/home/user'

/** Lines longer than this are hard to read, however wide the screen is. */
const MEASURE = 76

export const slug = (name: string) =>
  name
    .toLowerCase()
    .replaceAll(/[^a-z\d]+/g, '-')
    .replaceAll(/^-|-$/g, '')

export const fileOf = (folder: 'work' | 'projects' | 'stack', name: string) =>
  `${folder}/${slug(name)}.md`

/** The page as a folder of Markdown, with lines that fit the screen. */
export function files(columns: number): Record<string, string> {
  const width = Math.min(columns, MEASURE)
  const page = (title: string, ...parts: (string | undefined)[]) =>
    [`# ${title}`, ...parts]
      .filter((part) => part !== undefined)
      .map((part) =>
        part
          .split('\n')
          .map((line) => wrap(line.split(' '), width).join('\n'))
          .join('\n')
      )
      .join('\n\n')
      .concat('\n')

  const jobs = [JOB, ...PREVIOUS_JOBS].map((job): [string, string] => {
    const more: Record<string, string[]> = {
      Evolve: [
        `## ${ARTICLE.title}`,
        ARTICLE.detail,
        ARTICLE.results.map(([value, what]) => `- ${value} ${what}`).join('\n'),
        ARTICLE.href
      ],
      Fireblocks: [`## ${RECOVERY.name}`, RECOVERY.detail, RECOVERY.href]
    }
    const text = page(
      job.name,
      job.when,
      job.detail,
      job.href,
      ...(more[job.name] ?? [])
    )
    return [fileOf('work', job.name), text]
  })

  const shelves = STACK.map((shelf): [string, string] => [
    fileOf('stack', shelf.name),
    'hub' in shelf
      ? page(
          shelf.name,
          shelf.detail,
          [shelf.hub, ...shelf.agents]
            .map(({ name, href }) => `- ${name} ${href}`)
            .join('\n')
        )
      : page(
          shelf.name,
          ...shelf.tools.flatMap((tool) => [
            `## ${tool.name}`,
            `${tool.detail}\n${tool.href}`
          ])
        )
  ])

  const projects = PROJECTS.map(({ name, detail, href }): [string, string] => [
    fileOf('projects', name),
    page(name, detail, href)
  ])

  const all: Record<string, string> = {
    'readme.md': page('Grant Burry', SITE.description, INTRO, SITE.source),
    'school.md': page(
      SCHOOL.name,
      SCHOOL.when,
      SCHOOL.detail.join(''),
      SCHOOL.href
    ),
    'awards.md': page(
      'Awards',
      AWARDS.map(({ name, detail }) => `- ${name} ${detail}`).join('\n')
    ),
    'links.txt': LINKS.map(
      ({ id, handle }) => `${pad(id, 10)}${handle}\n`
    ).join(''),
    'key.asc': PGP_KEY,
    ...Object.fromEntries([...jobs, ...shelves, ...projects])
  }
  const entries = Object.entries(all).map(([path, text]): [string, string] => [
    `${HOME}/${path}`,
    text
  ])
  // An empty folder needs something in it.
  return { ...Object.fromEntries(entries), '/tmp/.keep': '' }
}
