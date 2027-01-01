import { defineCommand } from 'just-bash'

import { PGP_KEY } from '@/content/pgp-key'
import {
  ARTICLE,
  AWARDS,
  DESCRIPTORS,
  JOB,
  LINKS,
  PREVIOUS_JOBS,
  PROJECTS,
  RECOVERY,
  SECTIONS
} from '@/content/site'
import { STACK } from '@/content/stack'
import { LETTERS } from '@/wordmark/letters'

import { beside, box, type Ink, ink, pad, widthOf, wrap } from './ansi'
import { slug } from './files'

/** What a command can do to the page around the terminal. */
export interface Host {
  columns: () => number
  /** What the machine says about itself. */
  about: () => readonly (readonly [string, string])[]
  open: (href: string) => void
  /** Scrolls the page to a section. */
  go: (section: string) => void
  copy: (text: string) => Promise<boolean>
  /** Switches a setting, or turns it over, and returns what it is now. */
  setting: (name: 'motion', value?: boolean) => boolean
  replay: () => void
  clear: () => void
}

interface Context {
  ink: Ink
  /** As wide as the screen. */
  screen: number
  /** As wide as a paragraph should get. */
  width: number
  host: Host
  stdin: string
}

/** What to print. A `Failure` goes to stderr. */
type Output = readonly string[] | Failure

class Failure {
  readonly message: string

  constructor(message: string) {
    this.message = message
  }
}

interface Command {
  usage?: string
  help: string
  run: (args: readonly string[], context: Context) => Output | Promise<Output>
}

type Row = readonly [label: string, text: string | readonly string[]]

/** Labels with a text next to them, or below them where that leaves no room. */
function table(rows: readonly Row[], width: number) {
  const label = Math.max(...rows.map(([name]) => widthOf(name))) + 3
  const beside = width - label >= 24
  const indent = beside ? label : 2
  return rows.flatMap(([name, text]) => {
    const words = typeof text === 'string' ? text.split(' ') : text
    const lines = wrap(words, width - indent)
    const rest = lines.map((line) => ' '.repeat(indent) + line)
    return beside
      ? [pad(name, label) + (lines[0] ?? ''), ...rest.slice(1)]
      : [name, ...rest]
  })
}

const between = (blocks: readonly (readonly string[])[]) =>
  blocks.flatMap((lines, index) => (index ? ['', ...lines] : lines))

const find = <T extends { name: string }>(items: readonly T[], name = '') =>
  items.find((item) => slug(item.name) === slug(name)) ??
  items.find((item) => slug(item.name).startsWith(slug(name)))

const nothing = (command: string, name: string, names: readonly string[]) =>
  new Failure(
    `${command}: nothing here is called ${name}. Try ${names.join(', ')}.`
  )

const JOBS = [JOB, ...PREVIOUS_JOBS]

function work([name]: readonly string[], { ink, width }: Context): Output {
  if (!name) {
    const rows = JOBS.map((job): Row => [
      ink.run(`work ${slug(job.name)}`, job.name),
      job.when
    ])
    return [
      ...table(rows, width),
      '',
      ...wrap(
        ['The', 'long', 'version', 'is', 'in', `${ink.run('cat work/*.md')}.`],
        width
      )
    ]
  }
  const job = find(JOBS, name)
  if (!job)
    return nothing(
      'work',
      name,
      JOBS.map((item) => slug(item.name))
    )
  const text = (words: string) => wrap(words.split(' '), width - 4)
  const more = {
    Evolve: [
      ...table(
        ARTICLE.results.map(([value, what]) => [ink.bright(value), what]),
        width - 4
      ),
      '',
      ...text(ARTICLE.title).map((line) => ink.link(ARTICLE.href, line))
    ],
    Fireblocks: [
      ...text(RECOVERY.detail),
      '',
      ink.link(RECOVERY.href, RECOVERY.name)
    ]
  }[job.name as string]
  return box(
    ink,
    job.name,
    between([
      [ink.dim(job.when)],
      text(job.detail),
      ...(more ? [more] : []),
      ...(job.href ? [[ink.link(job.href, new URL(job.href).host)]] : [])
    ]),
    width
  )
}

function stack([name]: readonly string[], { ink, width }: Context): Output {
  if (!name) {
    const rows = STACK.map((shelf): Row => {
      const tools = 'hub' in shelf ? [shelf.hub, ...shelf.agents] : shelf.tools
      return [
        ink.run(`stack ${slug(shelf.name)}`, shelf.name),
        tools.map(
          (tool, index) =>
            tool.name.replaceAll(' ', '\u00A0') +
            (index < tools.length - 1 ? ',' : '')
        )
      ]
    })
    return table(rows, width)
  }
  const shelf = find(STACK, name)
  if (!shelf)
    return nothing(
      'stack',
      name,
      STACK.map((item) => slug(item.name))
    )
  if ('hub' in shelf) {
    return [
      ...wrap(shelf.detail.split(' '), width),
      '',
      ink.link(shelf.hub.href, shelf.hub.name),
      ...shelf.agents.map(
        ({ name, href }, index) =>
          `${index < shelf.agents.length - 1 ? '├' : '└'}── ${ink.link(href, name)}`
      )
    ]
  }
  return table(
    shelf.tools.map((tool) => [ink.link(tool.href, tool.name), tool.detail]),
    width
  )
}

function projects(_args: readonly string[], { ink, width }: Context): Output {
  return between(
    PROJECTS.map(({ name, href, detail }) => [
      href ? ink.link(href, name) : ink.bright(name),
      ...wrap(detail.split(' '), width)
    ])
  )
}

const open: Command['run'] = ([name], { host }) => {
  const names = [...LINKS.map(({ id }) => id), ...SECTIONS.map(({ id }) => id)]
  if (!name) return new Failure(`open: say what to open: ${names.join(', ')}.`)
  const key = name.toLowerCase()
  const link = LINKS.find(({ id }) => id === key)
  if (link) {
    host.open(link.href)
    return [`Opening ${link.name}.`]
  }
  const section = SECTIONS.find(({ id }) => id === key)
  if (!section) return nothing('open', name, names)
  host.go(section.id)
  return []
}

const copy: Command['run'] = async ([name], { host, stdin }) => {
  const email = LINKS.find(({ id }) => id === 'email')?.handle ?? ''
  const texts = new Map([
    ['key', PGP_KEY],
    ['email', email]
  ])
  const text = stdin || texts.get(name?.toLowerCase() ?? '')
  if (!text)
    return new Failure(
      'copy: say what to copy: key or email, or pipe something in.'
    )
  const copied = await host.copy(text)
  return copied
    ? [`Copied ${stdin ? 'it' : `the ${name}`}.`]
    : new Failure('copy: the browser refused clipboard access.')
}

const motion: Command['run'] = ([value], { host }) => {
  if (value && value !== 'on' && value !== 'off') {
    return new Failure('motion: it can only be on or off.')
  }
  const on = host.setting('motion', value ? value === 'on' : undefined)
  return [`motion ${on ? 'on' : 'off'}`]
}

/** The gb logo. A cell is two blocks high, so each half is one of 10 by 10. */
function logo() {
  const bars = LETTERS.filter(({ x }) => x === 0).flatMap(({ bars, word }) =>
    bars.map((bar) => ({ ...bar, x: bar.x + word * 90 }))
  )
  const lit = (x: number, y: number) =>
    bars.some((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h)
  return Array.from({ length: 5 }, (_, row) =>
    Array.from({ length: 17 }, (_, column) => {
      const top = lit(column * 10, row * 20)
      const bottom = lit(column * 10, row * 20 + 10)
      if (top) return bottom ? '█' : '▀'
      return bottom ? '▄' : ' '
    }).join('')
  )
}

const neofetch: Command['run'] = (_args, { ink, screen, width, host }) => {
  const mark = ['', ...logo().map((line) => ink.bright(line)), '']
  const facts = table(
    host.about().map(([name, value]) => [ink.red(name), value]),
    Math.min(width, 50)
  )
  const name = [ink.bright('guest@burry'), ink.dim('─'.repeat(11))]
  return beside(mark, [...name, ...facts], screen)
}

const LISTED = {
  whoami: {
    help: 'Who this is, for now',
    run: (() => {
      let times = 0
      return () => [DESCRIPTORS[times++ % DESCRIPTORS.length] ?? '']
    })()
  },
  work: {
    usage: '[name]',
    help: 'Where I have worked',
    run: work
  },
  stack: { usage: '[shelf]', help: 'What I build with', run: stack },
  projects: { help: 'Side quests', run: projects },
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
  },
  open: {
    usage: '<name>',
    help: 'Opens a link or a section',
    run: open
  },
  copy: {
    usage: '<name>',
    help: 'Copies the key or the email',
    run: copy
  },
  motion: {
    usage: '[on|off]',
    help: 'Turns animations on or off',
    run: motion
  },
  replay: {
    help: 'Plays the intro again',
    run: (_args, { host }) => {
      if (!host.setting('motion', true)) return []
      host.replay()
      return []
    }
  },
  neofetch: { help: 'The logo and its machine', run: neofetch },
  clear: {
    help: 'Wipes the screen',
    run: (_args, { host }) => {
      host.clear()
      return []
    }
  }
} satisfies Record<string, Command>

/** Folding the terminal is up to the session, so this one only has a text. */
const EXIT = 'Folds the terminal away'

/** What shows that there is a shell behind it. */
const EXAMPLES: readonly Row[] = [
  ['tree', 'Everything there is to read'],
  ['cat work/evolve.md', 'One of those files'],
  ['grep -il agent */*.md', 'Who mentions agents'],
  ['ls projects | wc -l', 'A count of the side quests']
]

function help(_args: readonly string[], { ink, screen, width }: Context) {
  const rows = Object.entries<Command>(LISTED).map(([name, { help }]): Row => [
    ink.run(name),
    help
  ])
  const commands = table([...rows, [ink.run('exit'), EXIT]], width - 4)
  const list = (width: number) => box(ink, 'help', commands, width)
  const examples = (width: number) =>
    box(
      ink,
      'It is a real shell, too',
      width < 52
        ? EXAMPLES.map(([line]) => ink.run(line))
        : table(
            EXAMPLES.map(([line, text]): Row => [ink.run(line), text]),
            width - 4
          ),
      width
    )
  // Next to each other, the first one only needs as much as it has to say.
  return screen < 104
    ? [...list(width), ...examples(width)]
    : beside(list(44), examples(58), screen)
}

const joke = (message: string): Command => ({
  help: '',
  run: () => new Failure(message)
})

const vim = joke('There is no way out of vim, so I left it out.')

const COMMANDS: Record<string, Command> = {
  ...LISTED,
  // `help` is a builtin, which the session replaces with this one.
  guide: { help: '', run: help },
  key: { help: '', run: () => PGP_KEY.trimEnd().split('\n') },
  hostname: { help: '', run: () => ['burry'] },
  uname: {
    help: '',
    run: ([flag]) => [
      flag === '-a' ? 'Browser burry just-bash wasm' : 'Browser'
    ]
  },
  sudo: joke('guest is not in the sudoers file. This incident is fine.'),
  vim,
  vi: vim,
  emacs: vim,
  nano: vim
}

/** A pipe carries bytes, as a string with one character for each. */
const decode = (bytes: unknown) =>
  new TextDecoder().decode(
    Uint8Array.from(bytes as string, (byte) => byte.charCodeAt(0))
  )

/** The widest a box or a paragraph gets. */
const MEASURE = 76

/** The commands of this site. `rich` says if a person is going to read them. */
export const commands = (host: Host, rich: () => boolean) =>
  Object.entries(COMMANDS).map(([name, { run }]) =>
    defineCommand(name, async (args, { stdin }) => {
      const output = await run(args, {
        ink: ink(rich()),
        screen: host.columns(),
        width: Math.min(host.columns(), MEASURE),
        host,
        stdin: decode(stdin)
      })
      return output instanceof Failure
        ? { stdout: '', stderr: `${output.message}\n`, exitCode: 1 }
        : {
            stdout: output.map((line) => `${line}\n`).join(''),
            stderr: '',
            exitCode: 0
          }
    })
  )

export const NAMES = Object.keys(COMMANDS).filter((name) => name !== 'guide')
