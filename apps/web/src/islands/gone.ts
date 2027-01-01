import { need } from '@/lib/island'

const TITLE = '404: NOT_FOUND'

/** Puts a dead host in place of the page, until someone loads it again. */
export function showGone() {
  const root = need(document, '#root')
  const { content } = need<HTMLTemplateElement>(root, '#gone')
  root.replaceChildren(content.cloneNode(true))
  document.title = TITLE
  need(root, '[data-deployment]').textContent =
    `iad1::guest-rm-rf-${Date.now()}`
  need(root, 'button').addEventListener('click', () => location.reload())
  scrollTo({ top: 0, behavior: 'instant' })
  need(root, 'h1').focus()
}
