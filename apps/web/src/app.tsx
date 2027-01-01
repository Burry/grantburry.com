import { Dock } from '@/components/dock'
import { Hero } from '@/components/hero'
import { Links } from '@/components/links'
import { External } from '@/components/parts'
import { PublicKey } from '@/components/public-key'
import { Scene } from '@/components/scene'
import { Work } from '@/components/work'
import { SITE } from '@/content/site'
import { Logo } from '@/wordmark/wordmark'

export type Page = 'home' | 'not-found'

function Home() {
  return (
    <>
      <a
        href="#work"
        className="sr-only z-50 bg-white px-4 py-3 text-black focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
      >
        Skip to content
      </a>
      <a
        href="#top"
        data-dock
        aria-label="Back to top"
        className="invisible fixed top-8 left-10 z-30 hidden w-[6.375rem] in-data-[docked=yes]:visible lg:block"
      >
        <Logo className="gpu:opacity-0 w-full" />
      </a>
      <Hero />
      <main className="px-5 md:px-10 lg:pl-66">
        <Work />
        <Links />
        <PublicKey />
      </main>
      <footer className="px-5 pt-40 pb-40 md:px-10 md:pt-64 lg:pl-66">
        <p
          data-quiet
          className="display max-w-[17ch] text-[clamp(2.25rem,1.4rem+3.4vw,4.75rem)]"
        >
          In my free time I let AI write code I don’t understand and ship it
          straight to prod.
        </p>
        <p data-quiet className="text-muted-foreground mt-8 text-lg">
          <External
            href={SITE.source}
            className="decoration-primary hover:text-primary text-white underline decoration-2 underline-offset-4"
          >
            Here is the code
          </External>
        </p>
      </footer>
    </>
  )
}

function NotFound() {
  return (
    <main className="flex min-h-[calc(100svh-3.5rem)] flex-col justify-between px-5 pt-6 pb-12 md:px-10 md:pt-10">
      <a href="/" data-logo aria-label="Home" className="w-28 md:w-40">
        <Logo className="gpu:opacity-0 w-full" />
      </a>
      <div className="lg:pl-56">
        <h1 data-quiet className="display text-[clamp(3rem,1.6rem+5.6vw,7rem)]">
          This page isn’t a thing.
        </h1>
        <p
          data-quiet
          className="mt-10 max-w-[44ch] text-xl/snug text-pretty md:text-2xl/snug"
        >
          You clicked on a bad link or fat-fingered your keyboard. Please
          consider the life choices that brought you here and then don’t do them
          again.
        </p>
      </div>
    </main>
  )
}

export function App({ page }: { page: Page }) {
  return (
    <>
      <Scene />
      {page === 'home' ? <Home /> : <NotFound />}
      <Dock home={page === 'home' ? '' : '/'} />
    </>
  )
}
