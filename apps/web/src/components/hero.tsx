import { ArrowDownIcon, EnvelopeSimpleIcon } from '@phosphor-icons/react'

import { LINKS, SITE } from '@/content/site'
import { Wordmark } from '@/wordmark/wordmark'

const block =
  'group flex h-20 items-center justify-between gap-6 px-6 text-xl font-medium text-black'

export function Hero() {
  return (
    <header
      id="top"
      className="flex min-h-[calc(100svh-3.5rem)] flex-col justify-between px-5 pt-6 pb-12 md:px-10 md:pt-10"
    >
      <h1>
        <span className="sr-only">{SITE.name}</span>
        <Wordmark />
      </h1>
      <div className="pt-24 lg:pl-56">
        <p
          data-quiet
          className="display hdr-white hdr-ink max-w-[14ch] text-[clamp(3rem,1.6rem+5.6vw,7rem)]"
        >
          {SITE.description}
        </p>
        <div className="mt-10 grid items-end gap-8 md:mt-14 xl:grid-cols-[1fr_auto]">
          <p
            data-quiet
            className="max-w-[36ch] text-xl/snug text-pretty text-white md:text-2xl/snug"
          >
            I’m a nerd from Seattle who writes lots of JavaScript because I need
            instant gratification.
          </p>
          <div className="grid gap-4 sm:grid-cols-2 xl:w-[36rem]">
            <a
              href={LINKS[0].href}
              data-slab="red"
              className={`${block} hdr-red bg-primary`}
            >
              Say hello
              <EnvelopeSimpleIcon aria-hidden="true" className="size-7" />
            </a>
            <a href="#work" data-slab="white" className={`${block} bg-white`}>
              See my work
              <ArrowDownIcon aria-hidden="true" className="size-7" />
            </a>
          </div>
        </div>
      </div>
    </header>
  )
}
