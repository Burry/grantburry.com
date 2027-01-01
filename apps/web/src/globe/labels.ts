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
  foot: Point
}

interface Spot {
  level: number
  /** Most names point away from the middle, where there is more room. */
  left: boolean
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
    const { offsetWidth, offsetHeight } = label.firstElementChild as HTMLElement
    const size = { width: offsetWidth, height: offsetHeight }
    sizes.set(label, size)
    return size
  }

  function raise({ label, x, y }: Pin, pins: readonly Pin[], width: number) {
    const size = sizes.get(label) ?? measure(label)
    const before = spots.get(label)
    const middle = x - width / 2
    const left = before && Math.abs(middle) < 40 ? before.left : middle < 0
    const order = Array.from({ length: LEVELS * 2 }, (_, index): Spot => ({
      level: index >> 1,
      left: index % 2 ? !left : left
    }))
    const current = order.findIndex(
      (spot) => spot.level === before?.level && spot.left === before.left
    )
    const options = order.map((spot, index) => {
      const edge = spot.left ? x - size.width : x
      const bottom = y - POLE - spot.level * (size.height + GAP)
      const box = {
        left: edge,
        right: edge + size.width,
        top: bottom - size.height,
        bottom
      }
      const gap = index < current ? SLACK : GAP - 1
      return { spot, gap, flag: { label, x, y, box } }
    })
    const fitting = options.filter(
      ({ gap, flag }) =>
        flag.box.top > 0 &&
        flag.box.left > 0 &&
        flag.box.right < width &&
        !pins.some((pin) => meet(flag.box, towerOf(pin), 0)) &&
        flags.every(
          (other) =>
            !meet(flag.box, other.box, gap) &&
            !crosses(flag, other.box) &&
            !crosses(other, flag.box)
        )
    )
    const polite = ({ flag }: (typeof options)[0]) =>
      !pins.some((pin) => blocks(flag.box, pin))
    return fitting.find(polite) ?? fitting[0]
  }

  return {
    /**
     * The first pins get the best places. Names don't move to a slightly better
     * one, unless the earth has come to rest.
     */
    place(pins: readonly Pin[], width: number, rests: boolean) {
      if (rests) spots.clear()
      flags = []
      for (const pin of pins) {
        const raised = raise(pin, pins, width)
        if (!raised) continue
        const { flag, spot } = raised
        const { label, x, y, box } = flag
        flags.push(flag)
        spots.set(label, spot)
        label.toggleAttribute('data-left', spot.left)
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
