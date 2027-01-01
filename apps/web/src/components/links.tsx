import {
  CurrencyDollarIcon,
  EnvelopeSimpleIcon,
  FileTextIcon,
  GithubLogoIcon,
  type Icon,
  LinkedinLogoIcon,
  SirenIcon,
  XLogoIcon
} from '@phosphor-icons/react'

import { type LinkId, LINKS } from '@/content/site'

import { Ink, Lit } from './lit'
import { External, PANEL, QUIET, Section } from './parts'

const ICONS: Record<LinkId, Icon> = {
  email: EnvelopeSimpleIcon,
  linkedin: LinkedinLogoIcon,
  github: GithubLogoIcon,
  x: XLogoIcon,
  cash: CurrencyDollarIcon,
  resume: FileTextIcon,
  fbi: SirenIcon
}

const SPANS: Partial<Record<LinkId, string>> = {
  email: 'col-span-2 md:row-span-2',
  resume: 'col-span-2',
  fbi: 'col-span-2'
}

export function Links() {
  return (
    <Section id="links" title="Links">
      <ul className="grid grid-cols-2 gap-px border bg-white/20 md:grid-cols-4">
        {LINKS.map((link) => {
          const Glyph = ICONS[link.id]
          const email = link.id === 'email'
          const short = link.id === 'resume' || link.id === 'fbi'
          return (
            <li key={link.id} className={`bg-black ${SPANS[link.id] ?? ''}`}>
              <External
                href={link.href}
                className={`flex h-full flex-col justify-between gap-10 p-5 md:p-7 ${short ? '' : 'min-h-44 md:min-h-60'} ${email ? 'not-hover:hdr-red bg-primary text-black hover:bg-white' : PANEL}`}
              >
                {email ? (
                  <Glyph
                    aria-hidden="true"
                    weight="light"
                    className="size-16 md:size-24"
                  />
                ) : (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 256 256"
                    className="size-9 md:size-11"
                  >
                    <Lit width={256} height={256}>
                      <Glyph weight="light" size={256} />
                    </Lit>
                  </svg>
                )}
                <span>
                  <span
                    className={`display block ${email ? 'text-[clamp(3rem,1.5rem+6vw,7rem)]' : 'text-2xl md:text-3xl'}`}
                  >
                    {email ? link.name : <Ink>{link.name}</Ink>}
                  </span>
                  <span
                    className={`mt-2 block text-sm ${email ? 'md:text-base' : QUIET}`}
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
