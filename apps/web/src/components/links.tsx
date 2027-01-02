import { LINK_MARKS } from '@/content/link-marks'
import { LINKS } from '@/content/site'

import { Ink } from './lit'
import { Mark } from './mark'
import { External, Panel } from './panel'
import { Section } from './section'

type Link = (typeof LINKS)[number]

/** Lets a long address break after a slash, and nowhere else. */
const Handle = ({ children }: { children: string }) =>
  children.split('/').map((part, index) => [
    index > 0 && (
      <>
        /<wbr />
      </>
    ),
    part
  ])

/** The one that matters most, on top of the others or in front of them. */
function Email({ link: { id, name, handle, href } }: { link: Link }) {
  const mark = LINK_MARKS[id]
  return (
    <External
      href={href}
      class="flex h-full flex-col justify-between gap-12 bg-primary p-(--pad) text-black transition-colors duration-150 not-hover:hdr-red hover:bg-white spread:gap-20"
    >
      <span class="flex h-[1.1em] items-start text-6xl pair:text-5xl split:text-6xl spread:text-8xl">
        <Mark mark={mark} class="w-auto" style={{ height: `${mark.size}em` }} />
      </span>
      <span class="flex flex-col gap-4">
        <span class="-ml-[0.06em] block display text-[clamp(3rem,1.5rem+6vw,7rem)] trim pair:text-[8.4cqi] spread:text-[clamp(3rem,1.5rem+6vw,7rem)]">
          {name}
        </span>
        <span class="block font-mono text-xs font-medium tracking-tight trim wide:text-sm wide:tracking-normal">
          {handle}
        </span>
      </span>
    </External>
  )
}

function Card({ link: { id, name, handle, href } }: { link: Link }) {
  const mark = LINK_MARKS[id]
  return (
    <Panel
      href={href}
      class="flex h-full flex-col justify-between gap-12 p-(--pad) spread:gap-20"
    >
      <span class="flex h-[1.1em] items-start text-4xl">
        <Mark
          mark={mark}
          lit={`link-${id}`}
          class="w-auto"
          style={{ height: `${mark.size}em` }}
        />
      </span>
      <span class="flex flex-col gap-4">
        <span class="block display text-2xl trim wide:text-3xl">
          <Ink>{name}</Ink>
        </span>
        <span class="block label text-xs tracking-tight trim wide:text-sm wide:tracking-normal">
          <Handle>{handle}</Handle>
        </span>
      </span>
    </Panel>
  )
}

export const Links = () => (
  <Section id="links" title="Links">
    <ul class="grid grid-cols-2 gap-px border bg-white/20 pair:grid-cols-3 spread:grid-cols-5">
      {LINKS.map((link) =>
        link.id === 'email' ? (
          <li class="col-span-full bg-black pair:col-span-1 pair:row-span-3 spread:col-span-2 spread:row-span-2">
            <Email link={link} />
          </li>
        ) : (
          <li class="bg-black">
            <Card link={link} />
          </li>
        )
      )}
    </ul>
  </Section>
)
