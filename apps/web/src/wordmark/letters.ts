export const STROKE = 20
export const LOGO_WIDTH = 170
export const WORD_WIDTH = 380
export const LINE_WIDTH = 800
export const GLYPH_HEIGHT = 100
export const STACK_OFFSET = 116
/** When the words sit on two lines. The `line` variant in CSS is the opposite. */
export const STACKED = '(max-width: 47.99rem) and (orientation: portrait)'

export type Edge = 'left' | 'right' | 'top' | 'bottom'

export interface Block {
  x: number
  y: number
  w: number
  h: number
}

/** Overlapping blocks share one path, so they stay solid at any opacity. */
export const pathOf = (blocks: readonly Block[], x: number, y = 0) =>
  blocks
    .map(({ w, h, ...at }) => `M${x + at.x} ${y + at.y}h${w}v${h}h${-w}z`)
    .join('')

export interface Bar extends Block {
  /** The edge the bar grows out of. */
  from: Edge
}

export interface Letter {
  char: string
  word: 0 | 1
  /** Offset inside its word. */
  x: number
  width: number
  bars: readonly Bar[]
}

const bar = (x: number, y: number, w: number, h: number, from: Edge): Bar => ({
  x,
  y,
  w,
  h,
  from
})

// Every glyph sits on the grid of the original gb logo: 20-unit strokes, a
// 10-unit counter, x-height 20 to 70, ascender 0, descender 100. Bars are
// listed in drawing order, each starting inside the end of the one before.
const GLYPHS = {
  g: [
    bar(0, 20, 20, 50, 'bottom'),
    bar(0, 20, 80, 20, 'left'),
    bar(60, 20, 20, 80, 'top'),
    bar(0, 50, 80, 20, 'right'),
    bar(40, 80, 40, 20, 'right')
  ],
  r: [bar(0, 20, 20, 50, 'bottom'), bar(0, 20, 50, 20, 'left')],
  a: [
    bar(10, 20, 70, 20, 'left'),
    bar(60, 20, 20, 50, 'top'),
    bar(0, 50, 80, 20, 'right'),
    bar(0, 45, 20, 25, 'bottom')
  ],
  n: [
    bar(0, 20, 20, 50, 'bottom'),
    bar(0, 20, 80, 20, 'left'),
    bar(60, 20, 20, 50, 'top')
  ],
  t: [
    bar(10, 0, 20, 70, 'top'),
    bar(0, 20, 50, 20, 'left'),
    bar(10, 50, 40, 20, 'left')
  ],
  b: [
    bar(0, 0, 20, 70, 'top'),
    bar(0, 50, 80, 20, 'left'),
    bar(60, 20, 20, 50, 'bottom'),
    bar(0, 20, 80, 20, 'right')
  ],
  u: [
    bar(0, 20, 20, 50, 'top'),
    bar(0, 50, 80, 20, 'left'),
    bar(60, 20, 20, 50, 'bottom')
  ],
  y: [
    bar(0, 20, 20, 50, 'top'),
    bar(0, 50, 80, 20, 'left'),
    bar(60, 20, 20, 80, 'top'),
    bar(40, 80, 40, 20, 'right')
  ]
} satisfies Record<string, readonly Bar[]>

const GAP = 10

function setWord(text: string, word: 0 | 1): Letter[] {
  let x = 0
  return Array.from(text, (char) => {
    const bars = GLYPHS[char as keyof typeof GLYPHS]
    const width = Math.max(...bars.map((b) => b.x + b.w))
    const letter: Letter = { char, word, x, width, bars }
    x += width + GAP
    return letter
  })
}

export const LETTERS: readonly Letter[] = [
  ...setWord('grant', 0),
  ...setWord('burry', 1)
]
