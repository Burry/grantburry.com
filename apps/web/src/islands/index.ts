import { crash } from '@/lib/crash'
import { all, type Island } from '@/lib/island'
import { erase } from '@/lib/signals'
import { holdZoom, trackReach } from '@/lib/viewport'

import { away } from './away'
import { dock } from './dock'
import { showGone } from './gone'
import { key } from './key'
import { motion } from './motion'
import { numbers } from './numbers'
import { perspective } from './perspective'
import { places } from './places'
import { recording } from './recording'
import { scene } from './scene'
import { sections } from './sections'
import { slide } from './slide'
import { stack } from './stack'
import { twoSided } from './two-sided'

/** What comes to life, for every element that matches. */
const ISLANDS: readonly (readonly [selector: string, island: Island])[] = [
  ['html', holdZoom],
  ['.corridor', trackReach],
  ['[data-scene]', scene],
  ['[data-slabs], [data-trophies]', perspective],
  ['[data-slabs], [data-trophies], .pile', away],
  ['.dock', dock],
  ['.dock-bar', sections],
  ['[data-motion-toggle]', motion],
  ['[data-stack]', stack],
  ['#key', key],
  ['[data-atlas]', places],
  ['#work [aria-controls="slide"]', slide],
  ['.two-sided button', twoSided],
  ['[data-clip]', recording],
  ['.numeral', numbers]
]

/** Starts everything on the page, and returns a way to stop all of it. */
export function mount() {
  const life = new AbortController()
  for (const [selector, island] of ISLANDS) {
    for (const element of all(document, selector)) {
      try {
        island(element, life.signal)
      } catch (error) {
        // The rest of the page works without this one.
        reportError(error)
      }
    }
  }

  async function end() {
    await crash()
    life.abort()
    showGone()
  }
  erase.on(() => void end(), life.signal)
  return () => life.abort()
}
