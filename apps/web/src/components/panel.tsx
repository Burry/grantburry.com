import type { Child, ClassList } from '@workspace/html'

interface LinkProps {
  href: string
  class?: ClassList
  children: Child
}

/** A link that opens a page of someone else in a new tab. */
export function External({ href, class: className, children }: LinkProps) {
  const away = href.startsWith('http')
  return (
    <a
      href={href}
      target={away ? '_blank' : undefined}
      rel={away ? 'noopener noreferrer' : undefined}
      class={className}
    >
      {children}
    </a>
  )
}

interface PanelProps extends Omit<LinkProps, 'href'> {
  href?: string | undefined
}

/** A card, which turns white under the pointer when it leads somewhere. */
export function Panel({ href, class: className, children }: PanelProps) {
  const look = ['bg-black/85', className]
  return href ? (
    <External href={href} class={['group flip', look]}>
      {children}
    </External>
  ) : (
    <div class={look}>{children}</div>
  )
}
