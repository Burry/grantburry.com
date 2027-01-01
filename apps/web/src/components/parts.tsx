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

export function Section({ id, title, children }: SectionProps) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="pt-40 md:pt-64">
      <h2
        id={`${id}-title`}
        className="display display-outline relative z-10 -mb-[0.16em] -ml-[0.04em] text-[clamp(4.5rem,2.5rem+10vw,11rem)] select-none"
      >
        {title}
      </h2>
      {children}
    </section>
  )
}

export function Arrow() {
  return (
    <ArrowUpRightIcon
      aria-hidden="true"
      className="text-muted-foreground group-hover:text-primary group-focus-visible:text-primary size-6 shrink-0 transition group-hover:translate-x-1 group-hover:-translate-y-1 motion-reduce:transform-none md:size-8"
    />
  )
}
