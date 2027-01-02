import { need } from '@/lib/island'

/** How far apart two names keep, in pixels. */
const GAP = 3
/** How much more room a name needs before it moves to a better place. */
const SLACK = 10
/** The length of the shortest pole. */
const POLE = 14
/** How many names may stand over each other. */
const LEVELS = 6

interface Point {
  x: number
  y: number
}

/** The top of a tower, where its name belongs. */
export interface Pin extends Point {
  label: HTMLElement
  /** The heaviest get the best places. */
  weight: number
  foot: Point
}

interface Spot {
  level: number
  left: boolean
}

interface Scene {
  pins: readonly Pin[]
  width: number
}

interface Box {
  left: number
  right: number
  top: number
  bottom: number
}

interface Flag extends Point {
  label: HTMLElement
  box: Box
}

const meet = (a: Box, b: Box, gap: number) =>
  a.left < b.right + gap &&
  b.left < a.right + gap &&
  a.top < b.bottom + gap &&
  b.top < a.bottom + gap

/** Names on the same pole only touch it, and don't count. */
const crosses = ({ x, y, box: { bottom } }: Flag, box: Box) =>
  x > box.left + 1 && x < box.right - 1 && bottom < box.bottom && y > box.top

/** Whether a name would be in the way of the pole of a pin below it. */
const blocks = (box: Box, { x, y }: Point) =>
  x > box.left + 1 &&
  x < box.right - 1 &&
  y > box.bottom &&
  y < box.bottom + 100

/** Names don't hide towers, not even those that have no room for a name. */
const towerOf = ({ x, y, foot }: Pin): Box => ({
  left: Math.min(x, foot.x) - 4,
  right: Math.max(x, foot.x) + 4,
  top: Math.min(y, foot.y) - 2,
  bottom: Math.max(y, foot.y) + 2
})

/**
 * Puts a name on a pole at every pin. Where pins are too close, the poles get
 * longer, like flags over each other. What finds no room stays hidden.
 */
export function createLabels(labels: readonly HTMLElement[]) {
  const sizes = new Map<HTMLElement, { width: number; height: number }>()
  const spots = new Map<HTMLElement, Spot>()
  let flags: Flag[] = []

  const measure = (label: HTMLElement) => {
    const { offsetWidth, offsetHeight } = need(label, 'span')
    const size = { width: offsetWidth, height: offsetHeight }
    sizes.set(label, size)
    return size
  }

  /** Tries both sides of a pole of one length. */
  function raise(pin: Pin, level: number, polite: boolean, scene: Scene) {
    const { label, x, y } = pin
    const size = sizes.get(label) ?? measure(label)
    const before = spots.get(label)
    const middle = x - scene.width / 2
    // Away from the middle, there is more room.
    const first = before && Math.abs(middle) < 40 ? before.left : middle < 0
    const bottom = y - POLE - level * (size.height + GAP)
    const gap = before && level < before.level ? SLACK : GAP - 1

    for (const left of [first, !first]) {
      const edge = left ? x - size.width : x
      const box = {
        left: edge,
        right: edge + size.width,
        top: bottom - size.height,
        bottom
      }
      const flag = { label, x, y, box }
      const fits =
        box.top > 0 &&
        box.left > 0 &&
        box.right < scene.width &&
        !scene.pins.some((other) => meet(box, towerOf(other), 0)) &&
        !(polite && scene.pins.some((other) => blocks(box, other))) &&
        flags.every(
          (other) =>
            !meet(box, other.box, gap) &&
            !crosses(flag, other.box) &&
            !crosses(other, box)
        )
      if (!fits) continue
      flags.push(flag)
      spots.set(label, { level, left })
      return true
    }
    return false
  }

  return {
    /**
     * Everyone tries the shortest pole first. Names don't move to a slightly
     * better place, unless the earth has come to rest.
     */
    place(pins: readonly Pin[], width: number, rests: boolean) {
      if (rests) spots.clear()
      flags = []
      const scene = { pins, width }
      // The lowest ones come first, because names go up from there.
      const sorted = pins.toSorted((a, b) => b.weight - a.weight || b.y - a.y)
      for (const weight of new Set(sorted.map((pin) => pin.weight))) {
        let waiting = sorted.filter((pin) => pin.weight === weight)
        for (const polite of [true, false]) {
          for (let level = 0; level < LEVELS; level++)
            waiting = waiting.filter((pin) => !raise(pin, level, polite, scene))
        }
      }

      for (const { label, x, y, box } of flags) {
        label.toggleAttribute('data-left', box.left < x)
        label.style.transform = `translate(${x}px, ${y}px)`
        label.style.setProperty('--pole', String(y - box.bottom))
      }
      const shown = new Set(flags.map(({ label }) => label))
      for (const label of labels) {
        label.toggleAttribute('data-shown', shown.has(label))
        if (!shown.has(label)) spots.delete(label)
      }
    },
    /** The name at a point of the picture. */
    at: (x: number, y: number) =>
      flags.find(({ box }) =>
        meet(box, { left: x, right: x, top: y, bottom: y }, GAP)
      )?.label,
    /** The font may have changed along with the size of the page. */
    forget: () => sizes.clear()
  }
}
