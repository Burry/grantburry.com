import {
  CurrencyDollarIcon,
  EnvelopeSimpleIcon,
  GithubLogoIcon,
  type Icon,
  LinkedinLogoIcon,
  SirenIcon,
  XLogoIcon
} from '@phosphor-icons/react'

import { type LinkId, LINKS } from '@/content/site'

import { External, Section } from './parts'

const ICONS: Record<LinkId, Icon> = {
  email: EnvelopeSimpleIcon,
  linkedin: LinkedinLogoIcon,
  github: GithubLogoIcon,
  x: XLogoIcon,
  cash: CurrencyDollarIcon,
  fbi: SirenIcon
}

const SPANS: Partial<Record<LinkId, string>> = {
  email: 'col-span-2 md:row-span-2',
  fbi: 'col-span-full'
}

export function Links() {
  return (
    <Section id="links" title="Links">
      <ul className="grid grid-cols-2 gap-px border bg-white/20 md:grid-cols-4">
        {LINKS.map((link) => {
          const Glyph = ICONS[link.id]
          const email = link.id === 'email'
          const face = email
            ? 'hdr-red bg-primary text-black'
            : 'bg-black/85 hover:bg-black/0 focus-visible:bg-black/0 max-lg:hover:bg-black'
          return (
            <li key={link.id} className={`bg-black ${SPANS[link.id] ?? ''}`}>
              <External
                href={link.href}
                data-slab={email ? 'red' : 'row'}
                className={`group flex h-full flex-col justify-between gap-10 p-5 transition-colors md:p-7 ${link.id === 'fbi' ? '' : 'min-h-44 md:min-h-60'} ${face}`}
              >
                <Glyph
                  aria-hidden="true"
                  weight="light"
                  className={email ? 'size-16 md:size-24' : 'size-9 md:size-11'}
                />
                <span>
                  <span
                    className={`display block ${email ? 'text-[clamp(3rem,1.5rem+6vw,7rem)]' : 'text-2xl md:text-3xl'}`}
                  >
                    {link.name}
                  </span>
                  <span
                    className={`mt-1 block font-mono text-sm ${email ? 'text-base' : 'text-muted-foreground'}`}
                  >
                    {link.handle}
                  </span>
                </span>
              </External>
            </li>
          )
        })}
      </ul>
    </Section>
  )
}
