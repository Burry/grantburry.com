import { LETTERS, pathOf, WORD_WIDTH } from '@/wordmark/letters'

const Word = ({ word, class: className }: { word: 0 | 1; class?: string }) => (
  <svg
    viewBox={`0 0 ${WORD_WIDTH} 100`}
    class={[
      'block w-full overflow-visible fill-current forced-colors:fill-[CanvasText]',
      className
    ]}
  >
    {LETTERS.filter((letter) => letter.word === word).map((letter) => (
      <path
        data-letter={`${word}:${letter.x}`}
        d={pathOf(letter.bars, letter.x)}
      />
    ))}
  </svg>
)

/** The flat wordmark. The scene draws over it once it is running. */
export const Wordmark = () => (
  <div
    aria-hidden="true"
    data-wordmark
    class="grid transition-opacity duration-300 gpu:opacity-0 forced-colors:gpu:opacity-100 line:grid-cols-2 line:gap-x-[5%]"
  >
    <Word word={0} />
    <Word word={1} class="mt-[4.2105%] line:mt-0" />
  </div>
)
