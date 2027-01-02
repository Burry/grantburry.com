import type { ClassList } from '@workspace/html'

import { type IconName, ICONS } from '@/content/icons'

interface Props {
  name: IconName
  class?: ClassList
  viewBox?: string
}

export const Icon = ({
  name,
  class: className,
  viewBox = '0 0 256 256'
}: Props) => (
  <svg
    aria-hidden="true"
    viewBox={viewBox}
    fill="currentColor"
    class={className}
  >
    <path d={ICONS[name]} />
  </svg>
)

/** Cropped to the arrow itself, so that it reaches the edges of its place. */
export const Arrow = ({ small }: { small?: boolean }) => (
  <Icon
    name="out"
    viewBox="56 56 144 144"
    class={[
      'size-3.5 shrink-0 quiet transition-transform group-hover:translate-x-1 group-hover:-translate-y-1 motion-reduce:transform-none',
      !small && 'md:size-4.5'
    ]}
  />
)
