import { type Island, watch } from '@/lib/island'

/**
 * Marks what is away from the screen, where `index.css` drops what it only takes
 * to look solid. Safari gives each side of a trophy a layer, and goes through all
 * of them in every frame, wherever on the page that is.
 */
export const away: Island = (part, signal) => {
  const mark = (near: boolean) => part.toggleAttribute('data-away', !near)
  watch(part, mark, signal, '50% 0px')
}
