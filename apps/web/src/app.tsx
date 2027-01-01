import { useEffect, useState } from 'react'

import { Awards } from '@/components/awards'
import { Dock } from '@/components/dock'
import { Gone } from '@/components/gone'
import { Hero } from '@/components/hero'
import { Links } from '@/components/links'
import { Ink } from '@/components/lit'
import { OpenGraph } from '@/components/open-graph'
import { External, INLINE_LINK } from '@/components/parts'
import { Projects } from '@/components/projects'
import { PublicKey } from '@/components/public-key'
import { Scene } from '@/components/scene'
import { Stack } from '@/components/stack'
import { Work } from '@/components/work'
import { SITE } from '@/content/site'
import { crash } from '@/lib/crash'
import { on } from '@/lib/signals'
import { Logo } from '@/wordmark/wordmark'

export type Page = 'home' | 'not-found' | 'open-graph'

function Home() {
  return (
    <>
      <a
        href="#work"
        className="sr-only z-50 bg-white px-4 py-3 text-black focus:not-sr-only focus:fixed focus:top-[calc(1rem+env(safe-area-inset-top))] focus:left-(--gutter-left)"
      >
        Skip to content
      </a>
      <a
        href="#top"
        data-dock
        aria-label="Back to top"
        className="invisible fixed top-8 left-(--gutter-left) z-30 hidden w-[6.375rem] in-data-[docked=yes]:visible lg:block"
      >
        <Logo className="gpu:opacity-0 w-full" />
      </a>
      <Hero />
      <main className="pr-(--gutter-right) pl-(--gutter-left) lg:pl-66">
        <Work />
        <Stack />
        <Projects />
        <Awards />
        <Links />
        <PublicKey />
      </main>
      <footer className="pt-(--between) pr-(--gutter-right) pb-40 pl-(--gutter-left) lg:pl-66">
        <p className="display max-w-[22ch] text-[clamp(2.25rem,1.4rem+3.2vw,4.5rem)]">
          <Ink>
            In my free time I let AI write code I don’t understand and ship it
            straight to prod.
          </Ink>
        </p>
        <p className="mt-10">
          <External href={SITE.source} className={`${INLINE_LINK} scrim`}>
            Here is the code
          </External>
        </p>
      </footer>
    </>
  )
}

function NotFound() {
  return (
    <main className="flex min-h-[calc(100svh-3.5rem)] flex-col justify-between pt-[calc(1.5rem+env(safe-area-inset-top))] pr-(--gutter-right) pb-12 pl-(--gutter-left) md:pt-[calc(2.5rem+env(safe-area-inset-top))]">
      <a href="/" data-logo aria-label="Home" className="w-28 md:w-40">
        <Logo className="gpu:opacity-0 w-full" />
      </a>
      <div className="lg:pl-56">
        <h1 className="display relative z-10 text-[clamp(3rem,1.6rem+5.6vw,7rem)]">
          <Ink>This page isn’t a thing.</Ink>
        </h1>
        <p className="scrim mt-10 max-w-[52ch] text-base/relaxed text-pretty md:text-lg/relaxed">
          You clicked on a bad link or fat-fingered your keyboard. Please
          consider the life choices that brought you here and then don’t do them
          again.
        </p>
      </div>
    </main>
  )
}

export function App({ page }: { page: Page }) {
  const [gone, setGone] = useState(false)
  useEffect(() => on('erase', () => void crash().then(() => setGone(true))), [])
  if (gone) return <Gone />

  return (
    <>
      <Scene />
      {page === 'home' && <Home />}
      {page === 'not-found' && <NotFound />}
      {page === 'open-graph' ? (
        <OpenGraph />
      ) : (
        <Dock home={page === 'home' ? '' : '/'} />
      )}
    </>
  )
}
