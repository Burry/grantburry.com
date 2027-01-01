import { type ComponentProps, useRef } from 'react'

import { usePerspective } from '@/lib/perspective'

import { External } from './parts'

const SIDES = ['top', 'bottom', 'left', 'right'] as const

/** A group of light blocks that share the scene's vanishing point. */
export function Slabs(props: ComponentProps<'div'>) {
  const ref = useRef<HTMLDivElement>(null)
  usePerspective(ref, '.slab')
  return <div ref={ref} data-slabs {...props} />
}

export function Slab({ children, className, ...props }: ComponentProps<'a'>) {
  return (
    <External {...props} className="slab">
      <span
        className={`slab-face font-heading flex h-full items-center justify-between gap-6 px-6 text-2xl font-semibold tracking-tight text-black ${className ?? ''}`}
      >
        {children}
      </span>
      {SIDES.map((side) => (
        <span key={side} aria-hidden="true" data-side={side} />
      ))}
    </External>
  )
}
