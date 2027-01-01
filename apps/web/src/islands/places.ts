import type { Atlas } from '@/content/places'
import type { Globe } from '@/globe/mount'
import { all, type Island, need, observe } from '@/lib/island'

const STEPS: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1 }

/** Switches between the three maps, and turns the globe to their places. */
export const places: Island = (atlas, signal) => {
  const stage = need(atlas, '[data-globe]')
  const tabs = all<HTMLButtonElement>(atlas, '[role=tab]')
  const buttons = all<HTMLButtonElement>(atlas, '[data-find]')
  const names = all(stage, '[data-place]')
  let globe: Globe | undefined
  let open = tabs[0]?.getAttribute('aria-controls') as Atlas['id']
  let picked: string | undefined

  function show(id: Atlas['id'], name?: string) {
    open = id
    picked = name
    for (const tab of tabs) {
      const panel = tab.getAttribute('aria-controls') ?? ''
      const here = panel === id
      tab.setAttribute('aria-selected', String(here))
      tab.tabIndex = here ? 0 : -1
      const element = need(atlas, `#${panel}`)
      if (here) element.removeAttribute('hidden')
      else element.setAttribute('hidden', 'until-found')
    }
    for (const button of buttons)
      button.setAttribute('aria-pressed', String(button.dataset.find === name))
    for (const label of names)
      label.toggleAttribute('data-picked', label.dataset.place === name)
    globe?.show(id, name)
  }
  const pick = (name = '') => show(open, name === picked ? undefined : name)

  async function start() {
    const force = new URLSearchParams(location.search).has('software')
    try {
      const { mountGlobe } = await import('@/globe/mount')
      globe = await mountGlobe(stage, { force, signal, onPick: pick })
      if (globe) show(open, picked)
    } catch (error) {
      console.warn('The globe failed to start:', error)
    }
    // The lists are enough without it.
    stage.hidden = !globe
  }

  atlas.addEventListener(
    'click',
    ({ target }) => {
      const button =
        target instanceof Element && target.closest<HTMLButtonElement>('button')
      if (!button) return
      if (button.dataset.find) pick(button.dataset.find)
      else show(button.getAttribute('aria-controls') as Atlas['id'])
    },
    { signal }
  )
  atlas.addEventListener(
    'beforematch',
    ({ target }) => {
      if (target instanceof Element) show(target.id as Atlas['id'])
    },
    { signal }
  )
  need(atlas, '[role=tablist]').addEventListener(
    'keydown',
    (event) => {
      const by = STEPS[event.key]
      const from = tabs.findIndex((tab) => tab === event.target)
      const tab = by && tabs.at((from + by) % tabs.length)
      if (!tab) return
      event.preventDefault()
      tab.focus()
      tab.click()
    },
    { signal }
  )

  const near = new IntersectionObserver(
    (entries) => {
      if (!entries.at(-1)?.isIntersecting) return
      near.disconnect()
      void start()
    },
    { rootMargin: '100%' }
  )
  observe(near, [atlas], signal)
}
