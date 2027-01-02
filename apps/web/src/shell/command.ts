import { slug } from '@/lib/text'

import type { Ink } from './ansi'

/** What a command can do to the page around the terminal. */
export interface Host {
  columns: () => number
  /** What the machine says about itself. */
  about: () => readonly (readonly [string, string])[]
  open: (href: string) => void
  /** Scrolls the page to a section. */
  go: (section: string) => void
  copy: (text: string) => Promise<boolean>
  /** Turns motion on or off, or over, and returns what it is now. */
  motion: (on?: boolean) => boolean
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

/** What goes to stderr. */
export class Failure {
  readonly message: string

  constructor(message: string) {
    this.message = message
  }
}

type Output = readonly string[] | Failure

type Run = (
  args: readonly string[],
  context: Context
) => Output | Promise<Output>

export interface Command {
  usage?: string
  /** Commands without one stay out of the list. */
  help?: string
  run: Run
}

/** By its name, or the start of it. */
export const find = <T extends { name: string }>(
  items: readonly T[],
  name: string
) =>
  items.find((item) => slug(item.name) === slug(name)) ??
  items.find((item) => slug(item.name).startsWith(slug(name)))

export const nothing = (
  command: string,
  name: string,
  names: readonly string[]
) =>
  new Failure(
    `${command}: nothing here is called ${name}. Try ${names.join(', ')}.`
  )
