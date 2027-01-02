import { need } from '@/lib/island'

/** Puts a dead host in place of the page, until someone loads it again. */
export function showGone() {
  const root = need(document, '#root')
  const { content } = need(root, '#gone', HTMLTemplateElement)
  root.replaceChildren(content.cloneNode(true))
  need(root, '[data-deployment]').textContent =
    `iad1::guest-rm-rf-${Date.now()}`
  need(root, 'button').addEventListener('click', () => location.reload())
  scrollTo({ top: 0, behavior: 'instant' })
  const title = need(root, 'h1')
  document.title = title.textContent
  title.focus()
}
