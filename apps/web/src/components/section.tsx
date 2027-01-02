import type { Child } from '@workspace/html'

interface Props {
  id: string
  title: string
  children: Child
}

/** The title stands on the first card, on the tail of a q or y if it has one. */
export function Section({ id, title, children }: Props) {
  const tail = /[gjpqy]/u.test(title)
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      class="-scroll-mt-(--between) pt-(--between)"
    >
      <h2
        id={`${id}-title`}
        class={[
          'pointer-events-none relative z-10 section-title -ml-[0.04em] display text-[clamp(4rem,2.2rem+9vw,10rem)] leading-[0.8] display-outline select-none trim',
          tail && '[--tail:0.22em]'
        ]}
      >
        <span class="hdr-outline">{title}</span>
      </h2>
      {children}
    </section>
  )
}
