import { StrictMode } from 'react'
import { prerender } from 'react-dom/static'

import { App, type Page } from './app'

export async function render(page: Page): Promise<string> {
  const { prelude } = await prerender(
    <StrictMode>
      <App page={page} />
    </StrictMode>
  )
  return new Response(prelude).text()
}
