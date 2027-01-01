import { ArrowUpRightIcon, TerminalWindowIcon } from '@phosphor-icons/react'

import { INTRO, LINKS, RESUME, SITE } from '@/content/site'
import { Wordmark } from '@/wordmark/wordmark'

import { Slab, Slabs } from './slabs'

export function Hero() {
  return (
    <header
      id="top"
      className="flex min-h-[calc(100svh-3.5rem)] flex-col justify-between px-5 pt-6 pb-14 md:px-10 md:pt-10"
    >
      <h1>
        <span className="sr-only">{SITE.name}</span>
        <Wordmark />
      </h1>
      <div className="pt-16 md:pt-24 lg:pl-56">
        <p className="display hdr-white hdr-ink relative z-10 max-w-[17ch] text-[clamp(1.75rem,min(10vw,1.35rem+5.3vw),6.5rem)]">
          {SITE.description}
        </p>
        <div className="mt-8 grid items-end gap-x-12 gap-y-16 md:mt-14 xl:grid-cols-[1fr_auto]">
          <p className="scrim max-w-[54ch] text-[0.9375rem]/relaxed text-pretty text-white md:text-lg/relaxed">
            {INTRO}
          </p>
          <Slabs className="grid gap-x-6 gap-y-12 sm:grid-cols-2 xl:w-[37rem]">
            <Slab href={LINKS[0].href} className="hdr-red bg-primary">
              Prompt me
              <TerminalWindowIcon aria-hidden="true" className="size-7" />
            </Slab>
            <Slab href={RESUME} className="hdr-white bg-white">
              Read my résumé
              <ArrowUpRightIcon aria-hidden="true" className="size-7" />
            </Slab>
          </Slabs>
        </div>
      </div>
    </header>
  )
}
