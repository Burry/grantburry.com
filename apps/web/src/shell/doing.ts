import { PGP_KEY } from '@/content/pgp-key'
import { LINKS, SECTIONS } from '@/content/site'
import { LETTERS } from '@/wordmark/letters'

import { type Command, Failure, nothing } from './command'
import { beside, table } from './layout'

const open: Command = {
  usage: '<name>',
  help: 'Opens a link or a section',
  run([name], { host }) {
    const names = [...LINKS, ...SECTIONS].map(({ id }) => id)
    if (!name)
      return new Failure(`open: say what to open: ${names.join(', ')}.`)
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
}

const copy: Command = {
  usage: '<name>',
  help: 'Copies the key or the email',
  async run([name], { host, stdin }) {
    const texts = new Map([
      ['key', PGP_KEY],
      ['email', LINKS.find(({ id }) => id === 'email')?.handle]
    ])
    const text = stdin || texts.get(name?.toLowerCase() ?? '')
    if (!text) {
      return new Failure(
        'copy: say what to copy: key or email, or pipe something in.'
      )
    }
    return (await host.copy(text))
      ? [`Copied ${stdin ? 'it' : `the ${name}`}.`]
      : new Failure('copy: the browser refused clipboard access.')
  }
}

const motion: Command = {
  usage: '[on|off]',
  help: 'Turns animations on or off',
  run([value], { host }) {
    if (value && value !== 'on' && value !== 'off')
      return new Failure('motion: it can only be on or off.')
    const on = host.motion(value ? value === 'on' : undefined)
    return [`motion ${on ? 'on' : 'off'}`]
  }
}

/** The gb logo. A cell is two blocks high, so each half is one of 10 by 10. */
function logo() {
  const initials = LETTERS.filter(({ x }) => x === 0).flatMap(
    ({ bars, word }) => bars.map((bar) => ({ ...bar, x: bar.x + word * 90 }))
  )
  const lit = (x: number, y: number) =>
    initials.some(
      (bar) =>
        x >= bar.x && x < bar.x + bar.w && y >= bar.y && y < bar.y + bar.h
    )
  return Array.from({ length: 5 }, (_row, row) =>
    Array.from({ length: 17 }, (_column, column) => {
      const top = lit(column * 10, row * 20)
      const bottom = lit(column * 10, row * 20 + 10)
      if (top) return bottom ? '█' : '▀'
      return bottom ? '▄' : ' '
    }).join('')
  )
}

const neofetch: Command = {
  help: 'The logo and its machine',
  run(_args, { ink, screen, width, host }) {
    const mark = ['', ...logo().map((line) => ink.bright(line)), '']
    const facts = table(
      host.about().map(([name, value]) => [ink.red(name), value]),
      Math.min(width, 50)
    )
    const name = [ink.bright('guest@burry'), ink.dim('─'.repeat(11))]
    return beside(mark, [...name, ...facts], screen)
  }
}

/** The commands that do something to the page. */
export const DOING = {
  open,
  copy,
  motion,
  replay: {
    help: 'Plays the intro again',
    run(_args, { host }) {
      host.motion(true)
      host.replay()
      return []
    }
  },
  neofetch,
  clear: {
    help: 'Wipes the screen',
    run(_args, { host }) {
      host.clear()
      return []
    }
  }
} satisfies Record<string, Command>
