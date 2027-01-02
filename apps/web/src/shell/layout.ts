import { type Ink, widthOf } from './ansi'

/** Lines longer than this are hard to read, however wide the screen is. */
export const MEASURE = 76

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

type Lines = readonly string[]

export type Row = readonly [label: string, text: string | Lines]

/** Labels with a text next to them, or below them where that leaves no room. */
export function table(rows: readonly Row[], width: number) {
  const label = Math.max(...rows.map(([name]) => widthOf(name))) + 3
  const fits = width - label >= 24
  const indent = fits ? label : 2
  return rows.flatMap(([name, text]) => {
    const words = typeof text === 'string' ? text.split(' ') : text
    const [first = '', ...rest] = wrap(words, width - indent)
    const below = (fits ? rest : [first, ...rest]).map(
      (line) => ' '.repeat(indent) + line
    )
    return [fits ? pad(name, label) + first : name, ...below]
  })
}

/** Puts an empty line between blocks. */
export const between = (blocks: readonly Lines[]) =>
  blocks.flatMap((lines, index) => (index ? ['', ...lines] : lines))

/** Hairlines around some lines, with a title in the top one. */
export function box(
  { bright, dim }: Ink,
  title: string,
  lines: Lines,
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
export function beside(left: Lines, right: Lines, width: number) {
  const gap = 3
  const edge = Math.max(...left.map(widthOf)) + gap
  if (edge + Math.max(...right.map(widthOf)) > width) return [...left, ...right]

  return Array.from({ length: Math.max(left.length, right.length) }, (_, row) =>
    `${pad(left[row] ?? '', edge)}${right[row] ?? ''}`.trimEnd()
  )
}
