import { Awards } from '@/components/awards'
import { Dock } from '@/components/dock'
import { Hero } from '@/components/hero'
import { Links } from '@/components/links'
import { Logo } from '@/components/logo'
import { Music } from '@/components/music'
import { Places } from '@/components/places'
import { Projects } from '@/components/projects'
import { PublicKey } from '@/components/public-key'
import { Stack } from '@/components/stack'
import { Work } from '@/components/work'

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

export const Home = () => (
  <>
    <SkipLink />
    <DockedLogo />
    <Hero />
    <main class="@container/page beside-logo pb-40">
      <Work />
      <Stack />
      <Projects />
      <Awards />
      <Places />
      <Music />
      <Links />
      <PublicKey />
    </main>
    <Dock />
  </>
)
