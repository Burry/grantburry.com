import { lazy, Suspense, useSyncExternalStore } from 'react'

import { useSettings } from '@/lib/settings'

const Rolling = lazy(() => import('./rolling'))

/** Digits that belong to a name, such as the one in Me4U, stay as they are. */
const NUMBER = /(?<![\p{L}\d.,])(\d[\d,]*\d(?:\.\d+)?|\d(?:\.\d+)?)/u

const never = () => () => {}
const useHydrated = () =>
  useSyncExternalStore(
    never,
    () => true,
    () => false
  )

/** Every other part is a number. What is attached to one stays on its line. */
function Word({ text, parts }: { text: string; parts: readonly string[] }) {
  const { motion } = useSettings()
  const rolls = useHydrated() && motion
  const still = <span className="numeral">{text}</span>
  return (
    <span className="whitespace-nowrap">
      {rolls ? (
        <Suspense fallback={still}>
          <Rolling text={text} parts={parts} />
        </Suspense>
      ) : (
        still
      )}
    </span>
  )
}

/** Text whose numbers roll in and out with the edges of the screen. */
export function Numbers({ children }: { children: string }) {
  return children.split(/(\s+)/).map((text, index) => {
    const parts = text.split(NUMBER)
    return parts.length > 1 ? (
      <Word key={index} text={text} parts={parts} />
    ) : (
      text
    )
  })
}
