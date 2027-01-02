import { BashShell } from '@wterm/just-bash'
import { type BashExecResult, defineCommand, getCommandNames } from 'just-bash'

import { wait } from '@/lib/loop'

import type { Host } from './command'
import { commands, DOCUMENTED, NAMES } from './commands'
import { erases, farewell } from './erase'
import { files, HOME } from './files'

export interface SessionHost extends Omit<Host, 'clear'> {
  write: (data: string) => void
  exit: () => void
  erase: () => void
  /** Milliseconds between two files that are deleted. */
  pace: () => number
  /** A line is done, and its output comes next. */
  onAnswer: (failed: boolean) => void
  onPrompt: (folder: string) => void
}

const ENV = {
  HOME,
  USER: 'guest',
  LOGNAME: 'guest',
  SHELL: '/bin/bash',
  TERM: 'xterm-256color'
}

// Functions win over builtins, which is how `help` becomes ours.
const PROFILE = `
shopt -s expand_aliases
help() {
  case " ${DOCUMENTED.join(' ')} " in
    *" \${1-} "*) guide "$@" ;;
    *) if [ $# -eq 0 ]; then guide; else builtin help "$@"; fi ;;
  esac
}
man() { help "$@"; }
less() { cat "$@"; }
more() { cat "$@"; }
ll() { ls -la "$@"; }
`.trim()

/** These need Node or a download, which browsers don't have. */
const MISSING = new Set([
  'gzip',
  'gunzip',
  'zcat',
  'tar',
  'python',
  'python3',
  'sqlite3',
  'yq',
  'xan'
])

const BUILTINS = [
  'cd',
  'echo',
  'export',
  'help',
  'less',
  'll',
  'man',
  'type',
  'unset'
]

const LEAVE = /^\s*(?:exit|logout)(?:\s+\d+)?\s*;?\s*$/u
const PIPED = /[|>`]|\$\(/u
/** A line that only defines a function, so that it can run again. */
const DEFINITION =
  /^\s*(?:function\s+[\w-]+(?:\s*\(\))?|[\w-]+\s*\(\))\s*\{[^]*\}\s*$/u
const INTERRUPT = '\u0003'
const END = '\u0004'
/** To the end of the line, and erase it. */
const EMPTY = '\u0005\u0015'
const LEAVING = `${EMPTY}exit\r`
const CLEAR = '\u001B[H\u001B[2J\u001B[3J'

const result = (stdout = '', stderr = '', exitCode = 0) => ({
  stdout,
  stderr,
  exitCode
})

export type Session = Awaited<ReturnType<typeof openSession>>

/**
 * A shell with the files and the commands of this site. just-bash starts from
 * nothing for every line, so this carries over what a line leaves behind.
 */
export async function openSession(host: SessionHost) {
  const prompt = (cwd: string) => {
    const atHome = cwd === HOME || cwd.startsWith(`${HOME}/`)
    const folder = atHome ? `~${cwd.slice(HOME.length)}` : cwd
    host.onPrompt(folder)
    return `\u001B[90m${folder}\u001B[0m \u001B[31m%\u001B[0m `
  }
  const content = files(host.columns())
  const shell = new BashShell({ env: ENV, cwd: HOME, files: content, prompt })
  await shell.attach(host.write)
  const { bash } = shell
  if (!bash) throw new Error('The shell did not start')

  const names = [...new Set([...NAMES, ...BUILTINS, ...getCommandNames()])]
    .filter((name) => !MISSING.has(name))
    .toSorted()
  const history: string[] = []
  const definitions: string[] = []
  let env: Record<string, string> = {}
  let status = 0
  let rich = true

  const clear = () => host.write(CLEAR)
  const extra = [
    ...commands({ ...host, clear }, () => rich),
    defineCommand('history', () => {
      const lines = history.map(
        (line, index) => `${String(index + 1).padStart(4)}  ${line}\n`
      )
      return Promise.resolve(result(lines.join('')))
    }),
    ...[...MISSING].map((name) =>
      defineCommand(name, () =>
        Promise.resolve(result('', `bash: ${name}: command not found\n`, 127))
      )
    )
  ]
  for (const command of extra) bash.registerCommand(command)

  async function erase() {
    const pace = host.pace()
    for (const line of farewell(Object.keys(content))) {
      host.write(line)
      if (pace) await wait(pace)
    }
    if (pace) await wait(pace * 12)
    host.erase()
    if (pace) await wait(60_000)
  }

  const exec = bash.exec.bind(bash)
  bash.exec = async (line, options): Promise<BashExecResult> => {
    // What Tab asks for has no signal. It looks for files, and for commands.
    if (!options?.signal) {
      const word = /^compgen -c "(?<start>.*?)" 2>/u.exec(line)?.groups?.[
        'start'
      ]
      if (word === undefined) return exec(line, options)
      const found = names.filter((name) => name.startsWith(word))
      return { ...result(found.join('\n')), env: {} }
    }

    history.push(line)
    if (LEAVE.test(line) || erases(line)) {
      if (LEAVE.test(line)) host.exit()
      else await erase()
      return { ...result(), env: {} }
    }

    rich = !PIPED.test(line)
    const script = [PROFILE, ...definitions, `(exit ${status})`, line]
    const answer = await exec(script.join('\n'), {
      ...options,
      env: { ...env, COLUMNS: String(host.columns()), ...options.env }
    })
    status = answer.exitCode
    env = answer.env
    if (status === 0 && DEFINITION.test(line)) definitions.push(line)
    host.onAnswer(status !== 0)
    return {
      ...answer,
      stderr: answer.stderr.replaceAll(/^bash: line \d+: /gmu, 'bash: ')
    }
  }

  // Keys wait for the line before them, except the one that interrupts it.
  let last = Promise.resolve()
  let typing = new AbortController()
  const queue = (task: () => Promise<void>) => {
    last = last.then(task, task)
    return last
  }

  return {
    send(data: string) {
      if (data === INTERRUPT) {
        typing.abort()
        return shell.handleInput(data)
      }
      return queue(() => shell.handleInput(data === END ? LEAVING : data))
    },
    /** Starts over with this command, as if it were the first. */
    redraw: (command: string) =>
      queue(async () => {
        await shell.handleInput(EMPTY)
        history.length = 0
        host.write(CLEAR + prompt(shell.cwd))
        await shell.handleInput(`${command}\r`)
      }),
    /** Types a command as a person would, in place of what is there. */
    type: (command: string, pause: number) =>
      queue(async () => {
        typing = new AbortController()
        const { signal } = typing
        await shell.handleInput(EMPTY)
        for (const key of pause ? command : [command]) {
          await shell.handleInput(key)
          if (pause) await wait(pause)
          if (signal.aborted) return
        }
        await shell.handleInput('\r')
      })
  }
}
