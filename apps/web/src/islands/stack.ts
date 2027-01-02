import { all, hit, type Island, need, onEnd } from '@/lib/island'
import { arrowOf, neighbor } from '@/lib/row'
import { mountPile } from '@/pile/mount'

const nameOf = (block?: HTMLElement) => block?.dataset.block ?? ''

/** Picks blocks up from the pile and puts them back. */
export const stack: Island = (root, signal) => {
  const pile = need(root, '.pile')
  const blocks = all(pile, '[data-block]')
  const controls = need(root, '[data-controls]')
  const hint = need(root, '[data-hint]')
  // Everything that has a seat in the same description is picked up together.
  const details = all(pile, '.pile-detail').map((element) => ({
    element,
    names: all(element, '[data-seat]').map(({ dataset }) => dataset.seat ?? '')
  }))
  const canvas = need(pile, 'canvas', HTMLCanvasElement)
  const physics = mountPile(pile, canvas, signal)
  let picked: HTMLElement | undefined
  let together: readonly string[] = []

  /** With `undefined`, everything goes back. */
  function pick(block?: HTMLElement) {
    picked = block
    const detail = details.find(({ names }) => names.includes(nameOf(block)))
    together = detail?.names ?? []
    for (const { element } of details)
      element.toggleAttribute('data-open', element === detail?.element)
    for (const other of blocks) {
      other.setAttribute('aria-pressed', String(other === block))
      // Only one of them is in the tab order, and the arrow keys lead to the rest.
      if (block) other.tabIndex = other === block ? 0 : -1
    }
    pile.toggleAttribute('data-picked', Boolean(block))
    controls.hidden = !block
    hint.hidden = Boolean(block)
    // The seats are part of what just opened, and get measured here.
    physics.hold(together)
  }

  function close() {
    picked?.focus({ preventScroll: true })
    pick()
  }

  function turn(by: number) {
    let to = neighbor(blocks, picked, by)
    // A diagram counts as one.
    while (to !== picked && together.includes(nameOf(to)))
      to = neighbor(blocks, to, by)
    pick(to)
  }

  root.addEventListener(
    'click',
    (event) => {
      const button = hit(event, 'button')
      if (!button) return
      if (button.dataset.turn) turn(Number(button.dataset.turn))
      else if (button === picked || !button.dataset.block) close()
      else pick(button)
    },
    { signal }
  )
  root.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape' && picked) {
        close()
        return
      }
      const by = arrowOf(event)
      const from = blocks.find((block) => block === document.activeElement)
      if (!by || !from) return
      event.preventDefault()
      const to = neighbor(blocks, from, by)
      for (const block of blocks) block.tabIndex = block === to ? 0 : -1
      to?.focus({ preventScroll: true })
      if (picked) pick(to)
    },
    { signal }
  )
  onEnd(signal, () => pick())
}
