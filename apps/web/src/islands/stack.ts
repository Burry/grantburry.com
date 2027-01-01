import { all, type Island, need, onEnd } from '@/lib/island'
import { mountPile } from '@/pile/mount'

const STEPS: Record<string, number> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1
}

const nameOf = (block?: HTMLElement) => block?.dataset.block

/** Picks blocks up from the pile and puts them back. */
export const stack: Island = (pile, signal) => {
  const blocks = all<HTMLButtonElement>(pile, '[data-block]')
  const controls = need(pile, '[data-controls]')
  // Everything that has a seat in the same description is picked up together.
  const details = all(pile, '.pile-detail').map((element) => ({
    element,
    names: all(element, '[data-seat]').map(({ dataset }) => dataset.seat ?? '')
  }))
  const physics = mountPile(pile, need(pile, 'canvas'), signal)
  let picked: HTMLButtonElement | undefined
  let together: readonly string[] = []

  /** With `undefined`, everything goes back. */
  function pick(block?: HTMLButtonElement) {
    picked = block
    const name = nameOf(block) ?? ''
    const detail = details.find(({ names }) => names.includes(name))
    together = detail?.names ?? []
    for (const { element } of details)
      element.toggleAttribute('data-open', element === detail?.element)
    for (const other of blocks)
      other.setAttribute('aria-pressed', String(other === block))
    pile.toggleAttribute('data-picked', Boolean(block))
    controls.hidden = !block
    // The seats are part of what just opened, and get measured here.
    physics.hold(together)
  }

  /** Only one block is in the tab order, and the arrow keys lead to the rest. */
  function focus(block?: HTMLButtonElement) {
    for (const other of blocks) other.tabIndex = other === block ? 0 : -1
    block?.focus({ preventScroll: true })
  }

  const close = () => {
    focus(picked)
    pick()
  }
  const next = (block: HTMLButtonElement | undefined, by: number) =>
    blocks.at(
      (blocks.findIndex((other) => other === block) + by) % blocks.length
    )

  function turn(by: number) {
    let to = next(picked, by)
    // A diagram counts as one.
    while (to !== picked && together.includes(nameOf(to) ?? ''))
      to = next(to, by)
    pick(to)
  }

  pile.addEventListener(
    'click',
    ({ target }) => {
      const button =
        target instanceof Element && target.closest<HTMLButtonElement>('button')
      if (!button) return
      const { block, turn: by } = button.dataset
      if (block) {
        focus(button)
        pick(button === picked ? undefined : button)
      } else if (by) turn(Number(by))
      else close()
    },
    { signal }
  )
  pile.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape' && picked) return close()
      const by = STEPS[event.key]
      const from = blocks.find((block) => block === document.activeElement)
      if (!by || !from) return
      event.preventDefault()
      const to = next(from, by)
      focus(to)
      if (picked) pick(to)
    },
    { signal }
  )
  onEnd(signal, () => pick())
}
