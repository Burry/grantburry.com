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

type Stroke = readonly [x: number, y: number, w: number, h: number, from: Edge]

// Every glyph sits on the grid of the original gb logo: 20-unit strokes, a
// 10-unit counter, x-height 20 to 70, ascender 0, descender 100. Bars are
// listed in drawing order, each starting inside the end of the one before.
const GLYPHS = {
  g: [
    [0, 20, 20, 50, 'bottom'],
    [0, 20, 80, 20, 'left'],
    [60, 20, 20, 80, 'top'],
    [0, 50, 80, 20, 'right'],
    [40, 80, 40, 20, 'right']
  ],
  r: [
    [0, 20, 20, 50, 'bottom'],
    [0, 20, 50, 20, 'left']
  ],
  a: [
    [10, 20, 70, 20, 'left'],
    [60, 20, 20, 50, 'top'],
    [0, 50, 80, 20, 'right'],
    [0, 45, 20, 25, 'bottom']
  ],
  n: [
    [0, 20, 20, 50, 'bottom'],
    [0, 20, 80, 20, 'left'],
    [60, 20, 20, 50, 'top']
  ],
  t: [
    [10, 0, 20, 70, 'top'],
    [0, 20, 50, 20, 'left'],
    [10, 50, 40, 20, 'left']
  ],
  b: [
    [0, 0, 20, 70, 'top'],
    [0, 50, 80, 20, 'left'],
    [60, 20, 20, 50, 'bottom'],
    [0, 20, 80, 20, 'right']
  ],
  u: [
    [0, 20, 20, 50, 'top'],
    [0, 50, 80, 20, 'left'],
    [60, 20, 20, 50, 'bottom']
  ],
  y: [
    [0, 20, 20, 50, 'top'],
    [0, 50, 80, 20, 'left'],
    [60, 20, 20, 80, 'top'],
    [40, 80, 40, 20, 'right']
  ]
} satisfies Record<string, readonly Stroke[]>

const GAP = 10

function setWord(
  text: readonly (keyof typeof GLYPHS)[],
  word: Letter['word']
): Letter[] {
  let end = 0
  return text.map((char) => {
    const bars = GLYPHS[char].map(([x, y, w, h, from]) => ({
      x,
      y,
      w,
      h,
      from
    }))
    const width = Math.max(...bars.map((bar) => bar.x + bar.w))
    const x = end
    end += width + GAP
    return { char, word, x, width, bars }
  })
}

export const LETTERS: readonly Letter[] = [
  ...setWord(['g', 'r', 'a', 'n', 't'], 0),
  ...setWord(['b', 'u', 'r', 'r', 'y'], 1)
]
