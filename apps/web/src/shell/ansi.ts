const ESC = '\u001B'
const STYLES = new RegExp(
  `${ESC}(?:\\[[\\d;]*m|\\]8;;[^${ESC}]*${ESC}\\\\)`,
  'gu'
)

/** What is left of a text without its colours and links. */
export const plain = (text: string) => text.replaceAll(STYLES, '')

/** How many columns a text takes up. */
// oxlint-disable-next-line typescript/no-misused-spread -- So counts a terminal.
export const widthOf = (text: string) => [...plain(text)].length

/** A link of this kind types a command instead of opening a page. */
const RUN = '#!'

export function commandIn(href: string): string | undefined {
  const { hash } = new URL(href)
  if (!hash.startsWith(RUN)) return
  return decodeURIComponent(hash.slice(RUN.length))
}

const styled = (codes: string) => (text: string) =>
  `${ESC}[${codes}m${text}${ESC}[0m`

const link = (href: string, text: string) =>
  `${ESC}]8;;${href}${ESC}\\${text}${ESC}]8;;${ESC}\\`

/** Ways to set text on the screen. */
const RICH = {
  /** What stands out. */
  bright: styled('1;97'),
  /** Lines and asides. */
  dim: styled('90'),
  red: styled('31'),
  /** Underlined, and opens a page. */
  link: (href: string, text: string) => link(href, styled('4')(text)),
  /** Red, and types a command. */
  run: (command: string, text = command) =>
    link(
      `https://grantburry.com/${RUN}${encodeURIComponent(command)}`,
      styled('31')(text)
    )
}

export type Ink = typeof RICH

/** The same words with nothing around them, for pipes and files. */
const PLAIN: Ink = {
  bright: (text) => text,
  dim: (text) => text,
  red: (text) => text,
  link: (_href, text) => text,
  run: (command, text) => text ?? command
}

export const ink = (rich: boolean) => (rich ? RICH : PLAIN)
