import type { Atlas } from '@/content/places'
import type { Globe } from '@/globe/mount'
import { all, hit, type Island, need, whenNear } from '@/lib/island'
import { load } from '@/lib/load'
import { arrowOf, neighbor } from '@/lib/row'

const MAPS = ['lived', 'traveled', 'skied'] as const satisfies Atlas['id'][]

/** Switches between the three maps, and turns the globe to their places. */
export const places: Island = (atlas, signal) => {
  const stage = need(atlas, '[data-globe]')
  const tabs = all(atlas, '[role=tab]')
  const panels = all(atlas, '[role=tabpanel]')
  const names = all(stage, '[data-place]')
  let globe: Globe | undefined
  let open: Atlas['id'] = 'lived'
  let picked: string | undefined

  function show(id: string | null | undefined, name?: string) {
    open = MAPS.find((map) => map === id) ?? open
    picked = name
    for (const tab of tabs) {
      const here = tab.getAttribute('aria-controls') === open
      tab.setAttribute('aria-selected', String(here))
      tab.tabIndex = here ? 0 : -1
    }
    for (const panel of panels) {
      if (panel.id === open) panel.removeAttribute('hidden')
      // Searching the page still finds what is in it.
      else panel.setAttribute('hidden', 'until-found')
    }
    for (const label of names)
      label.toggleAttribute('data-picked', label.dataset.place === name)
    globe?.show(open, name)
  }
  const pick = (name: string) => show(open, name === picked ? undefined : name)

  async function start() {
    globe = undefined
    try {
      const { mountGlobe } = await load(() => import('@/globe/mount'), signal)
      const onLost = () => void start()
      globe = await mountGlobe(stage, { onPick: pick, onLost }, signal)
      globe?.show(open, picked)
    } catch (error) {
      console.warn('The globe failed to start:', error)
    }
    stage.hidden = !globe
  }

  atlas.addEventListener(
    'click',
    (event) => {
      const tab = hit(event, '[role=tab]')
      if (tab) show(tab.getAttribute('aria-controls'))
    },
    { signal }
  )
  atlas.addEventListener(
    'beforematch',
    (event) => show(hit(event, '[role=tabpanel]')?.id),
    { signal }
  )
  need(atlas, '[role=tablist]').addEventListener(
    'keydown',
    (event) => {
      const by = arrowOf(event)
      const from = tabs.find((tab) => tab === event.target)
      if (!by || !from) return
      event.preventDefault()
      const tab = neighbor(tabs, from, by)
      tab?.focus()
      tab?.click()
    },
    { signal }
  )

  whenNear(atlas, () => void start(), signal)
}
