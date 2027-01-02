import {
  AWARDS,
  DESCRIPTORS,
  type Job,
  JOBS,
  LINKS,
  PROJECTS
} from '@/content/site'
import { type Graph, type Shelf, STACK, toolsOf } from '@/content/stack'
import { slug } from '@/lib/text'

import type { Ink } from './ansi'
import { type Command, find, nothing } from './command'
import { between, box, type Row, table, wrap } from './layout'

const slugs = (items: readonly { name: string }[]) =>
  items.map(({ name }) => slug(name))

function tellJob(job: Job, ink: Ink, width: number) {
  const inside = width - 4
  const text = (words: string) => wrap(words.split(' '), inside)
  const results = job.results?.map(({ title, href, detail, figures }) => [
    ...text(title).map((line) => ink.link(href, line)),
    ...(figures
      ? table(
          figures.map(([value, what]) => [ink.bright(value), what]),
          inside
        )
      : text(detail))
  ])
  const links = [job.href, job.proof?.href]
    .filter((href) => href !== undefined)
    .map((href) => [ink.link(href, new URL(href).host)])
  const parts = [
    [ink.dim(job.when)],
    text(job.detail),
    ...(results ?? []),
    ...links
  ]
  return box(ink, job.name, between(parts), width)
}

const work: Command = {
  usage: '[name]',
  help: 'Where I have worked',
  run([name], { ink, width }) {
    if (name) {
      const job = find(JOBS, name)
      return job ? tellJob(job, ink, width) : nothing('work', name, slugs(JOBS))
    }
    const rows = JOBS.map((job): Row => [
      ink.run(`work ${slug(job.name)}`, job.name),
      job.when
    ])
    const more = ['The', 'long', 'version', 'is', 'in']
    return [
      ...table(rows, width),
      '',
      ...wrap([...more, `${ink.run('cat work/*.md')}.`], width)
    ]
  }
}

/** With the spaces of a name kept together, and commas in between. */
const listOf = (shelf: Shelf | Graph) =>
  toolsOf(shelf).map(
    ({ name }, index, { length }) =>
      name.replaceAll(' ', '\u00A0') + (index < length - 1 ? ',' : '')
  )

function tellShelf(shelf: Shelf | Graph, ink: Ink, width: number) {
  if (!('hub' in shelf)) {
    return table(
      shelf.tools.map(({ name, href, detail }) => [
        ink.link(href, name),
        detail
      ]),
      width
    )
  }
  const { hub, agents, detail } = shelf
  return [
    ...wrap(detail.split(' '), width),
    '',
    ink.link(hub.href, hub.name),
    ...agents.map(
      ({ name, href }, index) =>
        `${index < agents.length - 1 ? '├' : '└'}── ${ink.link(href, name)}`
    )
  ]
}

const stack: Command = {
  usage: '[shelf]',
  help: 'What I build with',
  run([name], { ink, width }) {
    if (name) {
      const shelf = find(STACK, name)
      return shelf
        ? tellShelf(shelf, ink, width)
        : nothing('stack', name, slugs(STACK))
    }
    return table(
      STACK.map((shelf) => [
        ink.run(`stack ${slug(shelf.name)}`, shelf.name),
        listOf(shelf)
      ]),
      width
    )
  }
}

/** The commands that print what is on the page. */
export function reading() {
  let asked = 0
  return {
    whoami: {
      help: 'Who this is, for now',
      run: () => [DESCRIPTORS[asked++ % DESCRIPTORS.length] ?? '']
    },
    work,
    stack,
    projects: {
      help: 'Side quests',
      run: (_args, { ink, width }) =>
        between(
          PROJECTS.map(({ name, href, when, detail, back }) => [
            href ? ink.link(href, name) : ink.bright(name),
            ink.dim(when),
            ...wrap(
              (back ? `${detail} ${back.detail}` : detail).split(' '),
              width
            )
          ])
        )
    },
    awards: {
      help: 'What is on the mantelpiece',
      run: (_args, { ink, width }) =>
        table(
          AWARDS.map(({ name, detail }) => [ink.bright(name), detail]),
          width
        )
    },
    links: {
      help: 'How to reach me',
      run: (_args, { ink, width }) =>
        table(
          LINKS.map(({ id, handle, href }) => [
            ink.run(`open ${id}`, id),
            ink.link(href, handle)
          ]),
          width
        )
    }
  } satisfies Record<string, Command>
}
