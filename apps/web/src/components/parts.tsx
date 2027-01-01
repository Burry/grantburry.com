import { ArrowUpRightIcon } from '@phosphor-icons/react'
import type { ComponentProps, ReactNode } from 'react'

export function External({ href, ...props }: ComponentProps<'a'>) {
  const external = href?.startsWith('http')
  return (
    <a
      href={href}
      {...(external && { target: '_blank', rel: 'noopener noreferrer' })}
      {...props}
    />
  )
}

interface SectionProps {
  id: string
  title: string
  children: ReactNode
}

/** The title stands on the first card, on the tail of a q or y if it has one. */
export function Section({ id, title, children }: SectionProps) {
  const tail = /[gjpqy]/.test(title)
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="-scroll-mt-(--between) pt-(--between)"
    >
      <h2
        id={`${id}-title`}
        className={`display trim display-outline pointer-events-none relative z-10 -ml-[0.04em] text-[clamp(4rem,2.2rem+9vw,10rem)] select-none ${tail ? 'mb-[0.22em]' : ''}`}
      >
        <span className="hdr-outline">{title}</span>
      </h2>
      {children}
    </section>
  )
}

/** A panel that turns white under the pointer, text and all. */
export const PANEL =
  'group bg-black/85 transition-colors duration-150 hover:bg-white hover:text-black focus-visible:bg-white focus-visible:text-black'

/** Quieter text that stays readable when its panel turns white. */
export const QUIET =
  'text-muted-foreground group-hover:text-black group-focus-visible:text-black'

export const INLINE_LINK =
  'decoration-primary hover:text-primary text-white underline decoration-2 underline-offset-4'

/** Cropped to the arrow itself, so that it reaches the edges of its place. */
export function Arrow({ small }: { small?: boolean }) {
  return (
    <ArrowUpRightIcon
      aria-hidden="true"
      viewBox="56 56 144 144"
      className={`${QUIET} size-3.5 shrink-0 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1 motion-reduce:transform-none ${small ? '' : 'md:size-4.5'}`}
    />
  )
}
