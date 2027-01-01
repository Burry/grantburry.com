import { ArrowUpRightIcon, TerminalWindowIcon } from '@phosphor-icons/react'

import { INTRO, LINKS, RESUME, SITE } from '@/content/site'
import { Wordmark } from '@/wordmark/wordmark'

import { Headline } from './headline'
import { Slab, Slabs } from './slabs'

export function Hero() {
  return (
    <header
      id="top"
      className="flex min-h-[calc(100svh-3.5rem)] flex-col justify-between pt-[calc(1.5rem+env(safe-area-inset-top))] pr-(--gutter-right) pb-14 pl-(--gutter-left) md:pt-[calc(2.5rem+env(safe-area-inset-top))]"
    >
      <h1>
        <span className="sr-only">{SITE.name}</span>
        <Wordmark />
      </h1>
      <div className="pt-16 md:pt-[clamp(2.5rem,13svh-3.5rem,6rem)] lg:pl-56">
        <Headline className="text-[clamp(1.75rem,min(10vw,1.35rem+5.3vw,10svh),6.5rem)]" />
        <div className="mt-8 grid items-end gap-x-12 gap-y-16 md:mt-[clamp(2rem,9svh-2.75rem,3.5rem)] xl:grid-cols-[1fr_auto]">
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
