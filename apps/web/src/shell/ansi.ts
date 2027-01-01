const ESC = '\u001B'
const STYLES = new RegExp(
  `${ESC}(?:\\[[\\d;]*m|\\]8;;[^${ESC}]*${ESC}\\\\)`,
  'g'
)

/** Lines longer than this are hard to read, however wide the screen is. */
export const MEASURE = 76

/** What is left of a text without its colours and links. */
export const plain = (text: string) => text.replaceAll(STYLES, '')

/** How many columns a text takes up. */
export const widthOf = (text: string) => Array.from(plain(text)).length

export const pad = (text: string, width: number) =>
  text + ' '.repeat(Math.max(0, width - widthOf(text)))

/** Breaks a text between words, which may have colours and links of their own. */
export function wrap(words: readonly string[], width: number, space = ' ') {
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const longer = line ? line + space + word : word
    if (line && widthOf(longer) > width) {
      lines.push(line)
      line = word
    } else {
      line = longer
    }
  }
  return line ? [...lines, line] : lines
}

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
  run: (command, text = command) => text
}

export const ink = (rich: boolean) => (rich ? RICH : PLAIN)

/** Hairlines around some lines, with a title in the top one. */
export function box(
  { bright, dim }: Ink,
  title: string,
  lines: readonly string[],
  width: number
) {
  const rule = '─'.repeat(Math.max(0, width - widthOf(title) - 4))
  return [
    `${dim('┌')} ${bright(title)} ${dim(`${rule}┐`)}`,
    ...lines.map((line) => `${dim('│')} ${pad(line, width - 4)} ${dim('│')}`),
    dim(`└${'─'.repeat(Math.max(0, width - 2))}┘`)
  ]
}

/** Puts two blocks next to each other, or below each other if they don't fit. */
export function beside(
  left: readonly string[],
  right: readonly string[],
  width: number
) {
  const gap = 3
  const edge = Math.max(...left.map(widthOf)) + gap
  if (edge + Math.max(...right.map(widthOf)) > width) {
    return [...left, ...right]
  }
  return Array.from({ length: Math.max(left.length, right.length) }, (_, row) =>
    pad(left[row] ?? '', edge)
      .concat(right[row] ?? '')
      .trimEnd()
  )
}
