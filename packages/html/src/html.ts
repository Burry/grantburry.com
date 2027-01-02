export type { ClassList } from './elements'

/** Markup that goes on a page as it is. Everything else gets escaped. */
export class Html {
  readonly source: string

  constructor(source: string) {
    this.source = source
  }
}

export type Child =
  Html | string | number | boolean | undefined | readonly Child[]

export function render(child: Child): string {
  if (child instanceof Html) return child.source
  if (typeof child === 'object') return child.map(render).join('')
  if (child === undefined || typeof child === 'boolean') return ''
  return Bun.escapeHTML(String(child))
}
