import { Headline } from '@/components/hero'
import { Logo } from '@/components/logo'

/**
 * What a link to the site unfolds into: the top of the page, at 1200 by 630.
 * Most places show it at 16:9, which cuts 40 pixels off both sides, so the
 * margins are equal within the 1120 pixels that are left.
 *
 * Only the dev server has this page, and `scripts/open-graph.ts` photographs it.
 */
export const OpenGraph = () => (
  <main class="flex h-[630px] w-[1200px] flex-col justify-between px-[calc(40px+4.5rem)] py-18">
    <div data-logo class="w-52">
      <Logo />
    </div>
    <Headline class="-ml-[0.05em] text-[7.1rem]/none trim" />
  </main>
)
