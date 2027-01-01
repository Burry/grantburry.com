import { Logo } from '@/wordmark/wordmark'

import { Headline } from './headline'

/**
 * What a link to the site unfolds into: the top of the page, at 1200 by 630.
 * Only the dev server has this page, and `scripts/open-graph.ts` photographs it.
 */
export function OpenGraph() {
  return (
    <main className="flex h-[630px] w-[1200px] flex-col justify-between p-14">
      <div data-logo className="w-80">
        <Logo className="gpu:opacity-0 w-full" />
      </div>
      <Headline className="text-8xl/none" />
    </main>
  )
}
