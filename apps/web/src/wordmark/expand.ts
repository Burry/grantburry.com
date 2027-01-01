import {
  type Bar,
  type Block,
  type Letter,
  LETTERS,
  LINE_WIDTH,
  STACK_OFFSET,
  STROKE,
  WORD_WIDTH
} from './letters'

export interface LetterPose {
  letter: Letter
  /** Offset from the top left of the wordmark, in letter units. */
  x: number
  y: number
  /** Lift towards the viewer, in letter units. */
  lift: number
  blocks: Block[]
  /** The growing end, and how hot it is. */
  tip: { x: number; y: number; heat: number }
}

const LOGO_B_X = 90
const FINAL_B_X = LINE_WIDTH - WORD_WIDTH
// How far the b has to clear a letter's left edge before the letter starts, and
// how far past its right edge the b is when the letter is done.
const LEAD = 50
const TRAIL = 40
const TRAVEL_END = 0.62
const TAIL_START = 0.5
const TAIL_STAGGER = 0.08
const TAIL_LENGTH = 1 - TAIL_START - 3 * TAIL_STAGGER
const EMERGE = 0.14

const clamp = (value: number) => Math.min(1, Math.max(0, value))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2
const easeOut = (t: number) => 1 - (1 - t) ** 3

function growBar(bar: Bar, amount: number, size: number): Block {
  const w = mix(STROKE, bar.w, amount) * size
  const h = mix(STROKE, bar.h, amount) * size
  const inset = (STROKE - STROKE * size) / 2
  return {
    x: bar.from === 'right' ? bar.x + bar.w - w - inset : bar.x + inset,
    y: bar.from === 'bottom' ? bar.y + bar.h - h - inset : bar.y + inset,
    w,
    h
  }
}

function tipOf(bar: Bar, block: Block) {
  const half = STROKE / 2
  return {
    x: bar.from === 'left' ? block.x + block.w - half : block.x + half,
    y: bar.from === 'top' ? block.y + block.h - half : block.y + half
  }
}

/** Extrudes a letter's bars one after the other, like a single drawn stroke. */
function growLetter(letter: Letter, growth: number) {
  const lengths = letter.bars.map((b) => Math.max(b.w, b.h) - STROKE)
  const total = lengths.reduce((sum, length) => sum + length, 0)
  const size = easeOut(clamp(growth / EMERGE))
  let drawn = clamp((growth - EMERGE) / (1 - EMERGE)) * total

  const blocks: Block[] = []
  let tip = { x: 0, y: 0, heat: 0 }
  for (const [index, bar] of letter.bars.entries()) {
    if (growth <= 0 || (index > 0 && drawn <= 0)) break
    const length = lengths[index] ?? 0
    const block = growBar(bar, clamp(drawn / length), size)
    drawn -= length
    blocks.push(block)
    tip = { ...tipOf(bar, block), heat: size * (1 - growth) ** 0.5 }
  }
  return { blocks, tip }
}

/**
 * The wordmark between the gb logo (0) and "grant burry" (1). The b slides out
 * to where it belongs, "rant" fills the space it opens, and "urry" follows it.
 * Scrolling runs the same function backwards.
 */
export function expand(progress: number, stacked: boolean): LetterPose[] {
  const p = clamp(progress)
  const travel = easeInOut(clamp(p / TRAVEL_END))
  const bx = mix(LOGO_B_X, FINAL_B_X, travel)
  const wordX = stacked ? 0 : FINAL_B_X
  const wordY = stacked ? STACK_OFFSET : 0

  return LETTERS.map((letter, index) => {
    const x = letter.x + (letter.word ? wordX : 0)
    const y = letter.word ? wordY : 0

    if (letter.char === 'g' || letter.char === 'b') {
      const moving = letter.char === 'b'
      return {
        letter,
        x: moving ? mix(LOGO_B_X, x, travel) : x,
        y: moving ? mix(0, y, travel) : y,
        lift: moving ? Math.sin(travel * Math.PI) * (stacked ? 46 : 14) : 0,
        ...growLetter(letter, 1)
      }
    }

    const growth =
      letter.word === 0
        ? clamp((bx - letter.x - LEAD) / (letter.width + TRAIL - LEAD))
        : clamp((p - TAIL_START - (index - 6) * TAIL_STAGGER) / TAIL_LENGTH)
    return { letter, x, y, lift: 0, ...growLetter(letter, growth) }
  })
}
