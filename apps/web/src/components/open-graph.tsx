import { Logo } from '@/wordmark/wordmark'

import { Headline } from './headline'

/**
 * What a link to the site unfolds into: the top of the page, at 1200 by 630.
 * Most places show it at 16:9, which cuts 40 pixels off both sides, so the
 * margins are equal within the 1120 pixels that are left.
 *
 * Only the dev server has this page, and `scripts/open-graph.ts` photographs it.
 */
export function OpenGraph() {
  return (
    <main className="flex h-[630px] w-[1200px] flex-col justify-between px-[calc(40px+4.5rem)] py-18">
      <div data-logo className="w-52">
        <Logo className="gpu:opacity-0 w-full" />
      </div>
      <Headline className="trim -ml-[0.05em] text-[7.1rem]/none" />
    </main>
  )
}
