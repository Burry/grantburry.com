import { BashShell } from '@wterm/just-bash'
import { type BashExecResult, defineCommand, getCommandNames } from 'just-bash'

import { commands, type Host, NAMES } from './commands'
import { files, HOME } from './files'

export interface SessionHost extends Omit<Host, 'clear'> {
  /** Puts text on the screen. */
  write: (data: string) => void
  /** Folds the terminal away. */
  exit: () => void
  /** Everything is gone, and the page with it. */
  erase: () => void
  /** How long to wait between two files that are deleted, in milliseconds. */
  pace: () => number
  /** A line is done, and its output comes next. */
  onAnswer: (failed: boolean) => void
  /** The prompt is about to show this folder. */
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
help() { if [ $# -eq 0 ]; then guide; else builtin help "$@"; fi; }
man() { help "$@"; }
less() { cat "$@"; }
more() { cat "$@"; }
ll() { ls -la "$@"; }
`.trim()

/** These need zlib, which Node has and browsers don't. */
const MISSING = ['gzip', 'gunzip', 'zcat']

const BUILTINS = [
  'cd',
  'echo',
  'export',
  'exit',
  'help',
  'less',
  'll',
  'man',
  'type',
  'unset'
]

const LEAVE = /^\s*(exit|logout)(\s+\d+)?\s*;?\s*$/
const PIPED = /[|>`]|\$\(/
const DEFINITION =
  /^\s*(unalias|alias|function|shopt)\s|^\s*[\w-]+\s*\(\)\s*\{[^]*\}\s*$/
const INTERRUPT = '\u0003'
const END = '\u0004'
/** To the end of the line, and then erase back to the start. */
const EMPTY = '\u0005\u0015'
const LEAVING = `${EMPTY}exit\r`
const CLEAR = '\u001B[H\u001B[2J\u001B[3J'

/**
 * Whether a line deletes everything there is. The shell would only delete its
 * own copy, so the session plays this out instead.
 */
export const erases = (line: string) =>
  line.split(/&&|\|\||[;|&]/).some((part) => {
    const words = part
      .trim()
      .replace(/^sudo\s+/, '')
      .split(/\s+/)
    const flags = words.filter((word) => word.startsWith('-'))
    return (
      words[0] === 'rm' &&
      flags.some((flag) => /^(-\w*r\w*|--recursive)$/i.test(flag)) &&
      words.some((word) => /^\/+[*.]?$/.test(word))
    )
  })

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const answer = (stdout = ''): BashExecResult => ({
  stdout,
  stderr: '',
  exitCode: 0,
  env: {}
})

export type Session = Awaited<ReturnType<typeof openSession>>

/**
 * A shell with the files and the commands of this site. just-bash starts from
 * nothing for every line, so this carries over what a line leaves behind.
 */
export async function openSession(host: SessionHost) {
  const prompt = (cwd: string) => {
    const folder =
      cwd === HOME || cwd.startsWith(`${HOME}/`)
        ? `~${cwd.slice(HOME.length)}`
        : cwd
    host.onPrompt(folder)
    return `\u001B[90m${folder}\u001B[0m \u001B[31m%\u001B[0m `
  }
  const content = files(host.columns())
  const shell = new BashShell({ env: ENV, cwd: HOME, files: content, prompt })
  await shell.attach(host.write)
  const { bash } = shell
  if (!bash) throw new Error('The shell did not start')

  const names = [...new Set([...NAMES, ...BUILTINS, ...getCommandNames()])]
    .filter((name) => !MISSING.includes(name))
    .toSorted()
  const history: string[] = []
  const definitions: string[] = []
  let env: Record<string, string> = {}
  let status = 0
  let rich = true

  const clear = () => host.write(CLEAR)
  for (const command of commands({ ...host, clear }, () => rich)) {
    bash.registerCommand(command)
  }

  bash.registerCommand(
    defineCommand('history', () =>
      Promise.resolve({
        stdout: history
          .map((line, index) => `${String(index + 1).padStart(4)}  ${line}\n`)
          .join(''),
        stderr: '',
        exitCode: 0
      })
    )
  )
  for (const name of MISSING) {
    bash.registerCommand(
      defineCommand(name, () =>
        Promise.resolve({
          stdout: '',
          stderr: `bash: ${name}: command not found\n`,
          exitCode: 127
        })
      )
    )
  }

  async function erase() {
    const pace = host.pace()
    const gone = [
      ...Object.keys(content).toReversed(),
      '/home/user',
      '/usr/bin/vim',
      '/usr/bin/rm'
    ]
    for (const path of gone) {
      host.write(`\u001B[90mremoved '${path}'\u001B[0m\r\n`)
      if (pace) await wait(pace)
    }
    host.write(
      "\u001B[31mrm: cannot remove '/home/grant/ego': Device or resource busy\u001B[0m\r\n"
    )
    if (pace) await wait(pace * 12)
    host.erase()
    // There is no shell to come back to.
    if (pace) await wait(60_000)
  }

  const exec = bash.exec.bind(bash)
  bash.exec = async (line, options) => {
    // What Tab asks for has no signal. It looks for files, and for commands.
    if (!options?.signal) {
      const word = /^compgen -c (".*?") 2>/.exec(line)?.[1]
      if (!word) return exec(line, options)
      const start = JSON.parse(word) as string
      return answer(names.filter((name) => name.startsWith(start)).join('\n'))
    }

    history.push(line)
    if (LEAVE.test(line)) {
      host.exit()
      return answer()
    }

    if (erases(line)) {
      await erase()
      return answer()
    }

    rich = !PIPED.test(line)
    const script = [PROFILE, ...definitions, `(exit ${status})`, line]
    const result = await exec(script.join('\n'), {
      ...options,
      env: { ...env, COLUMNS: String(host.columns()), ...options.env }
    })
    status = result.exitCode
    env = result.env
    if (status === 0 && DEFINITION.test(line)) definitions.push(line)
    host.onAnswer(status !== 0)
    return {
      ...result,
      stderr: result.stderr.replaceAll(/^bash: line \d+: /gm, 'bash: ')
    }
  }

  // Keys wait for the line before them, except the one that interrupts it.
  let last = Promise.resolve()
  const queue = (task: () => Promise<void>) => (last = last.then(task))

  return {
    send(data: string) {
      if (data === INTERRUPT) return shell.handleInput(data)
      return queue(() => shell.handleInput(data === END ? LEAVING : data))
    },
    /** Starts over with this command, as if it were the first. */
    redraw: (command: string) =>
      queue(async () => {
        history.length = 0
        host.write(CLEAR + prompt(shell.cwd))
        await shell.handleInput(`${command}\r`)
      }),
    /** Types a command as a person would, in place of what is there. */
    type: (command: string, pause: number) =>
      queue(async () => {
        await shell.handleInput(EMPTY)
        for (const key of pause ? command : [command]) {
          await shell.handleInput(key)
          if (pause) await wait(pause)
        }
        await shell.handleInput('\r')
      })
  }
}
