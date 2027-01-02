import type { Style } from '@workspace/html/elements'

import type { Mark as MarkProps } from '@/content/stack-marks'

import { Lit } from './lit'

interface Props {
  mark: MarkProps
  /** Makes it brighter than white, and has to be unique on the page. */
  lit?: string
  class?: string
  style?: Style
}

/** The mark of a tool or a link, in the colour of the text around it. */
export function Mark({ mark, lit, class: className, style }: Props) {
  const { viewBox, paths } = mark
  const shapes = paths.map((path) => <path d={path} />)
  return (
    <svg
      aria-hidden="true"
      viewBox={viewBox}
      fill-rule="evenodd"
      class={['fill-current', className]}
      style={style}
    >
      {lit ? (
        <Lit id={lit} viewBox={viewBox}>
          {shapes}
        </Lit>
      ) : (
        shapes
      )}
    </svg>
  )
}
