import { render as toHtml } from '@workspace/html'

import { Gone } from '@/components/gone'
import { Scene } from '@/components/scene'

import { Head, HiddenHead } from './head'
import { Home } from './home'
import { NotFound } from './not-found'
import { OpenGraph } from './open-graph'

export { SITE } from '@/content/site'
export { files } from './files'
export { PICTURE } from './head'

const PAGES = { home: Home, 'not-found': NotFound, 'open-graph': OpenGraph }

export type Page = keyof typeof PAGES

export interface Place {
  /** Where this copy of the site is. */
  origin: string
  /** Changes with the picture for link previews. */
  picture: string
}

/** A page as HTML, for the two holes in `index.html`. */
export function render(page: Page, place: Place) {
  const Content = PAGES[page]
  return {
    head: toHtml(page === 'home' ? <Head {...place} /> : <HiddenHead />),
    body: toHtml(
      <>
        <Scene />
        <Content />
        <Gone />
      </>
    )
  }
}
