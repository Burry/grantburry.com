import { PGP_FINGERPRINT } from '@/content/pgp-key'
import { DESCRIPTORS, JOBS, LINKS, PREVIOUS_JOBS } from '@/content/site'

export type Effect =
  | { type: 'go'; id: string }
  | { type: 'open'; href: string }
  | { type: 'copy'; what: 'key' | 'email' }
  | { type: 'setting'; name: 'hdr' | 'motion'; value: boolean | undefined }
  | { type: 'replay' }
  | { type: 'clear' }
  | { type: 'exit' }

export interface Result {
  lines: readonly string[]
  effect?: Effect
  error?: boolean
}

interface Command {
  usage?: string
  about: string
  /** Full inputs offered as completions, when they are not just the name. */
  complete?: readonly string[]
  run: (argument: string, count: number) => Result
}

const say = (...lines: string[]): Result => ({ lines })
const fail = (...lines: string[]): Result => ({ lines, error: true })

const setting =
  (name: 'hdr' | 'motion') =>
  (argument: string): Result => {
    if (argument && argument !== 'on' && argument !== 'off') {
      return fail(`usage: ${name} [on|off]`)
    }
    const value = argument ? argument === 'on' : undefined
    return { lines: [], effect: { type: 'setting', name, value } }
  }

const pad = (text: string) => text.padEnd(18)

export const COMMANDS: Record<string, Command> = {
  help: {
    about: 'List commands',
    run: () =>
      say(
        ...Object.entries(COMMANDS).map(
          ([name, { usage, about }]) =>
            pad(usage ? `${name} ${usage}` : name) + about
        )
      )
  },
  whoami: {
    about: 'Who Grant is, one answer at a time',
    run: (_, count) => say(DESCRIPTORS[count % DESCRIPTORS.length] ?? '')
  },
  work: {
    about: 'Where Grant works and has worked',
    run: () => ({
      lines: [
        ...JOBS.map((job) => pad(job.name) + job.when),
        ...PREVIOUS_JOBS.map((job) => pad(job.name) + job.when)
      ],
      effect: { type: 'go', id: 'work' }
    })
  },
  links: {
    about: 'Where else to find Grant',
    run: () => ({
      lines: LINKS.map((link) => pad(link.id) + link.handle),
      effect: { type: 'go', id: 'links' }
    })
  },
  key: {
    about: 'Show the PGP fingerprint',
    run: () => ({
      lines: [PGP_FINGERPRINT.match(/.{4}/g)?.join(' ') ?? ''],
      effect: { type: 'go', id: 'key' }
    })
  },
  open: {
    usage: '<link>',
    about: 'Open a link',
    complete: LINKS.map((link) => `open ${link.id}`),
    run: (argument) => {
      const link = LINKS.find(({ id }) => id === argument.toLowerCase())
      if (!link) {
        return fail(`usage: open ${LINKS.map(({ id }) => id).join('|')}`)
      }
      return {
        lines: [`Opening ${link.href}`],
        effect: { type: 'open', href: link.href }
      }
    }
  },
  copy: {
    usage: 'key|email',
    about: 'Copy to the clipboard',
    complete: ['copy key', 'copy email'],
    run: (argument) =>
      argument === 'key' || argument === 'email'
        ? { lines: [], effect: { type: 'copy', what: argument } }
        : fail('usage: copy key|email')
  },
  motion: {
    usage: 'on|off',
    about: 'Start or stop the animation',
    complete: ['motion on', 'motion off'],
    run: setting('motion')
  },
  hdr: {
    usage: 'on|off',
    about: 'Allow colours brighter than white',
    complete: ['hdr on', 'hdr off'],
    run: setting('hdr')
  },
  replay: {
    about: 'Play the intro again',
    run: () => ({ lines: [], effect: { type: 'replay' } })
  },
  clear: {
    about: 'Clear the terminal',
    run: () => ({ lines: [], effect: { type: 'clear' } })
  },
  exit: {
    about: 'Fold the prompt away',
    run: () => ({ lines: [], effect: { type: 'exit' } })
  }
}

const COMPLETIONS = Object.entries(COMMANDS).flatMap(([name, { complete }]) => [
  name,
  ...(complete ?? [])
])

/** The rest of the first command that starts with what has been typed. */
export function suggest(input: string): string {
  const typed = input.toLowerCase()
  if (!typed.trim()) return ''
  const match = COMPLETIONS.find(
    (option) => option.startsWith(typed) && option !== typed
  )
  return match?.slice(typed.length) ?? ''
}

/** `count` is how many times this command has run before. */
export function run(input: string, count = 0): Result {
  const [name = '', ...rest] = input.trim().split(/\s+/)
  const key = name.toLowerCase()
  if (key === 'sudo') {
    return fail('grant is not in the sudoers file. This incident is fine.')
  }
  if (!Object.hasOwn(COMMANDS, key)) {
    return fail(`${name}: command not found. Try help.`)
  }
  return COMMANDS[key]?.run(rest.join(' '), count) ?? fail('')
}
