import { type Command as Registered, defineCommand } from 'just-bash'

import { PGP_KEY } from '@/content/pgp-key'

import { ink as inkFor } from './ansi'
import { type Command, Failure, type Host } from './command'
import { DOING } from './doing'
import { beside, box, MEASURE, type Row, table } from './layout'
import { reading } from './reading'

/** What shows that there is a shell behind it. */
const EXAMPLES = [
  ['tree', 'Everything there is to read'],
  ['cat work/evolve.md', 'One of those files'],
  ['grep -il agent */*.md', 'Who mentions agents'],
  ['ls projects | wc -l', 'A count of the side quests']
] as const

const LISTED: Record<string, Command> = {
  ...reading(),
  ...DOING,
  // The session catches this one, so it only needs its text.
  exit: { help: 'Folds the terminal away', run: () => [] }
}

const guide: Command = {
  run([name], { ink, screen, width }) {
    const known = name ? LISTED[name] : undefined
    if (name && known)
      return [`${name} ${known.usage ?? ''}`.trim(), `    ${known.help}.`]

    const rows = Object.entries(LISTED).map(([command, { help = '' }]): Row => [
      ink.run(command),
      help
    ])
    const list = (wide: number) =>
      box(ink, 'help', table(rows, width - 4), wide)
    const examples = (wide: number) => {
      const lines = EXAMPLES.map(([line, text]): Row => [ink.run(line), text])
      return box(
        ink,
        'It is a real shell, too.',
        wide < 52 ? lines.map(([line]) => line) : table(lines, width - 4),
        wide
      )
    }
    // Next to each other, the first one only needs as much as it has to say.
    return screen < 104
      ? [...list(width), ...examples(width)]
      : beside(list(44), examples(58), screen)
  }
}

const joke = (message: string): Command => ({ run: () => new Failure(message) })

const vim = joke('There is no way out of vim, so I left it out.')

const COMMANDS: Record<string, Command> = {
  ...LISTED,
  // `help` is a builtin, which the session replaces with this one.
  guide,
  key: { run: () => PGP_KEY.trimEnd().split('\n') },
  hostname: { run: () => ['burry'] },
  uname: {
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
const decode = (bytes: string) =>
  new TextDecoder().decode(
    Uint8Array.from(bytes, (byte) => byte.codePointAt(0) ?? 0)
  )

/** The commands of this site. `rich` says if a person is going to read them. */
export const commands = (host: Host, rich: () => boolean): Registered[] =>
  Object.entries(COMMANDS).map(([name, { run }]) =>
    defineCommand(name, async (args, { stdin }) => {
      const output = await run(args, {
        ink: inkFor(rich()),
        screen: host.columns(),
        width: Math.min(host.columns(), MEASURE),
        host,
        // oxlint-disable-next-line typescript/no-base-to-string -- Only its type is an object.
        stdin: decode(String(stdin))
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

/** What `help NAME` knows about, where the shell itself has other answers. */
export const DOCUMENTED = Object.keys(LISTED)

export const NAMES = Object.keys(COMMANDS).filter((name) => name !== 'guide')
