import { type Block, LETTERS, WORD_WIDTH } from './letters'

// Overlapping bars share one path, so the letters stay solid at any opacity.
const path = (bars: readonly Block[], x: number) =>
  bars.map((b) => `M${x + b.x} ${b.y}h${b.w}v${b.h}h${-b.w}z`).join('')

function Word({ word, className }: { word: 0 | 1; className: string }) {
  return (
    <svg
      viewBox={`0 0 ${WORD_WIDTH} 100`}
      className={`block w-full overflow-visible fill-current forced-colors:fill-[CanvasText] ${className}`}
    >
      {LETTERS.filter((letter) => letter.word === word).map((letter) => (
        <path
          key={letter.x}
          data-letter={`${letter.word}:${letter.x}`}
          d={path(letter.bars, letter.x)}
        />
      ))}
    </svg>
  )
}

/** The flat wordmark. The scene draws over it once it is running. */
export function Wordmark() {
  return (
    <div
      aria-hidden="true"
      data-wordmark
      className="gpu:opacity-0 forced-colors:gpu:opacity-100 line:grid-cols-2 line:gap-x-[5%] grid transition-opacity duration-300"
    >
      <Word word={0} className="" />
      <Word word={1} className="line:mt-0 mt-[4.2105%]" />
    </div>
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 170 100" aria-hidden="true" className={className}>
      <path
        fill="currentColor"
        d="M40 100h40V20H0v50h60v10H40v20zM20 40h40v10H20V40zm90-40H90v70h80V20h-60V0zm0 40h40v10h-40V40z"
      />
    </svg>
  )
}
