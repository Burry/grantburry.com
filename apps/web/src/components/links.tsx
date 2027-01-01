import {
  CalendarDotsIcon,
  EnvelopeSimpleIcon,
  FileTextIcon,
  GithubLogoIcon,
  type Icon,
  LinkedinLogoIcon,
  WalletIcon,
  XLogoIcon
} from '@phosphor-icons/react'

import { type LinkId, LINKS } from '@/content/site'

import { Ink, Lit } from './lit'
import { External, PANEL, QUIET, Section } from './parts'

const ICONS: Record<LinkId, Icon> = {
  email: EnvelopeSimpleIcon,
  meet: CalendarDotsIcon,
  linkedin: LinkedinLogoIcon,
  github: GithubLogoIcon,
  x: XLogoIcon,
  wallet: WalletIcon,
  resume: FileTextIcon
}

const RED = 'not-hover:hdr-red bg-primary text-black hover:bg-white'

/** Email takes a row of its own, or four places next to six equal cards. */
export function Links() {
  return (
    <Section id="links" title="Links">
      <ul className="grid grid-cols-2 gap-px border bg-white/20 md:grid-cols-3 xl:grid-cols-5">
        {LINKS.map((link) => {
          const Glyph = ICONS[link.id]
          const email = link.id === 'email'
          const red = email || link.id === 'meet'
          return (
            <li
              key={link.id}
              className={`bg-black ${email ? 'col-span-full xl:col-span-2 xl:row-span-2' : ''}`}
            >
              <External
                href={link.href}
                className={`flex h-full min-h-44 flex-col justify-between gap-10 p-5 md:min-h-60 md:p-6 ${red ? RED : PANEL}`}
              >
                {red ? (
                  <Glyph
                    aria-hidden="true"
                    weight="light"
                    className={
                      email ? 'size-16 md:size-24' : 'size-9 md:size-11'
                    }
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
                    {red ? link.name : <Ink>{link.name}</Ink>}
                  </span>
                  <span
                    className={`mt-2 block text-sm wrap-anywhere ${email ? 'md:text-base' : ''} ${red ? '' : QUIET}`}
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
