import { ArrowUpRightIcon, TerminalWindowIcon } from '@phosphor-icons/react'

import { LINKS, RESUME, SITE } from '@/content/site'
import { Wordmark } from '@/wordmark/wordmark'

import { External } from './parts'

const face =
  'flex h-full items-center justify-between gap-6 px-6 font-heading text-2xl font-semibold tracking-tight text-black'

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
          <p className="scrim max-w-[52ch] text-[0.9375rem]/relaxed text-pretty text-white md:text-lg/relaxed">
            I work out of Seattle, where I run swarms of agents, vibe code the
            first version of nearly everything, and keep enough evals and
            tracing around to find out which parts were a mistake.
          </p>
          <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 xl:w-[37rem]">
            <a href={LINKS[0].href} className="slab">
              <span
                className={`${face} hdr-red bg-primary shadow-[0_0_3rem_-1rem_#f00]`}
              >
                Prompt me
                <TerminalWindowIcon aria-hidden="true" className="size-7" />
              </span>
            </a>
            <External href={RESUME} className="slab">
              <span
                className={`${face} hdr-white bg-white shadow-[0_0_3rem_-1rem_#fff]`}
              >
                Read my résumé
                <ArrowUpRightIcon aria-hidden="true" className="size-7" />
              </span>
            </External>
          </div>
        </div>
      </div>
    </header>
  )
}
