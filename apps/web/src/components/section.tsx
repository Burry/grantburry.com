import type { Child } from '@workspace/html'

interface Props {
  id: string
  title: string
  children: Child
}

/** The title stands on the first card, on the tail of a q or y if it has one. */
export function Section({ id, title, children }: Props) {
  const tail = /[gjpqy]/.test(title)
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      class="-scroll-mt-(--between) pt-(--between)"
    >
      <h2
        id={`${id}-title`}
        class={[
          'display trim display-outline pointer-events-none relative z-10 -ml-[0.04em] text-[clamp(4rem,2.2rem+9vw,10rem)] select-none',
          tail && 'mb-[0.22em]'
        ]}
      >
        <span class="hdr-outline">{title}</span>
      </h2>
      {children}
    </section>
  )
}
