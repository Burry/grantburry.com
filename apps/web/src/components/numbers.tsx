import { splitNumbers } from '@/lib/text'

/** Marks the words with a number in them, which `islands/numbers.ts` rolls. */
export const Numbers = ({ children }: { children: string }) =>
  children
    .split(/(\s+)/u)
    .map((word) =>
      splitNumbers(word).length > 1 ? <span class="numeral">{word}</span> : word
    )
