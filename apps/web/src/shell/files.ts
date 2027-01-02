import { QUIP, SETS } from '@/content/music'
import { PGP_FILE, PGP_KEY } from '@/content/pgp-key'
import { ATLASES } from '@/content/places'
import {
  AWARDS,
  INTRO,
  JOBS,
  LINKS,
  PROJECTS,
  SCHOOL,
  SITE
} from '@/content/site'
import { STACK, toolsOf } from '@/content/stack'
import { slug } from '@/lib/text'

import { MEASURE, pad, wrap } from './layout'

export const HOME = '/home/user'

const fileOf = (folder: 'work' | 'projects' | 'stack', name: string) =>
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

  const jobs = JOBS.map((job): [string, string] => {
    const results = job.results?.flatMap(({ title, detail, figures, href }) => [
      `## ${title}`,
      detail,
      figures?.map(([value, what]) => `- ${value} ${what}`).join('\n'),
      href
    ])
    const { name, when, detail, href, proof } = job
    return [
      fileOf('work', name),
      page(name, when, detail, href, proof?.href, ...(results ?? []))
    ]
  })

  const shelves = STACK.map((shelf): [string, string] => [
    fileOf('stack', shelf.name),
    'hub' in shelf
      ? page(
          shelf.name,
          shelf.detail,
          toolsOf(shelf)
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

  const projects = PROJECTS.map(
    ({ name, when, detail, href, back }): [string, string] => [
      fileOf('projects', name),
      page(name, when, detail, back?.detail, href)
    ]
  )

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
    'music.md': page(
      'Music',
      QUIP,
      ...SETS.flatMap(({ name, detail, href }) => [
        `## ${name}`,
        `${detail}\n${href}`
      ])
    ),
    'places.md': page(
      'Places',
      ...ATLASES.flatMap(({ name, stats, detail, places }) => [
        `## ${name}`,
        `${stats.map((stat) => stat.join(' ')).join(', ')}.\n${detail}`,
        places.map((place) => `- ${place.name}`).join('\n')
      ])
    ),
    'links.txt': LINKS.map(
      ({ id, handle }) => `${pad(id, 10)}${handle}\n`
    ).join(''),
    [PGP_FILE]: PGP_KEY,
    ...Object.fromEntries([...jobs, ...shelves, ...projects])
  }
  const entries = Object.entries(all).map(([path, text]): [string, string] => [
    `${HOME}/${path}`,
    text
  ])
  // An empty folder needs something in it.
  return { ...Object.fromEntries(entries), '/tmp/.keep': '' }
}
