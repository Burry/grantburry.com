import { Awards } from '@/components/awards'
import { Dock } from '@/components/dock'
import { Hero } from '@/components/hero'
import { Links } from '@/components/links'
import { Ink } from '@/components/lit'
import { Logo } from '@/components/logo'
import { External } from '@/components/panel'
import { Projects } from '@/components/projects'
import { PublicKey } from '@/components/public-key'
import { Stack } from '@/components/stack'
import { Work } from '@/components/work'
import { SITE } from '@/content/site'

const SkipLink = () => (
  <a
    href="#work"
    class="sr-only z-50 bg-white px-4 py-3 text-black focus:not-sr-only focus:fixed focus:top-[calc(1rem+env(safe-area-inset-top))] focus:left-(--gutter-left)"
  >
    Skip to content
  </a>
)

/** Where the letters of the hero fold up to, next to the page. */
const DockedLogo = () => (
  <a
    href="#top"
    data-dock
    aria-label="Back to top"
    class="invisible fixed top-8 left-(--gutter-left) z-30 hidden w-[6.375rem] in-data-docked:visible lg:block"
  >
    <Logo />
  </a>
)

const Footer = () => (
  <footer class="beside-logo pt-(--between) pb-40">
    <p class="display max-w-[22ch] text-[clamp(2.25rem,1.4rem+3.2vw,4.5rem)]">
      <Ink>
        In my free time I let AI write code I don’t understand and ship it
        straight to prod.
      </Ink>
    </p>
    <p class="mt-10">
      <span class="scrim">
        <External href={SITE.source} class="inline-link">
          Here is the code
        </External>
        .
      </span>
    </p>
  </footer>
)

export const Home = () => (
  <>
    <SkipLink />
    <DockedLogo />
    <Hero />
    <main class="beside-logo">
      <Work />
      <Stack />
      <Projects />
      <Awards />
      <Links />
      <PublicKey />
    </main>
    <Footer />
    <Dock />
  </>
)
