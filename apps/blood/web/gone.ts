import { crash } from '@/lib/crash'

/** What is left after `rm -rf /`, which loading the page again undoes. */
export async function erase() {
  await crash()
  const page = document.querySelector<HTMLTemplateElement>('#gone')
  const root = document.getElementById('root')
  if (!page || !root) return
  root.replaceChildren(page.content.cloneNode(true))
  document.title = '404: NOT_FOUND'
  scrollTo({ top: 0, behavior: 'instant' })
  const id = root.querySelector('[data-id]')
  if (id) id.textContent = `iad1::guest-rm-rf-${Date.now()}`
  root.querySelector('h1')?.focus()
  root
    .querySelector('button')
    ?.addEventListener('click', () => location.reload())
}
