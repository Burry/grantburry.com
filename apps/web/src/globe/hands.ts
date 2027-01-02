export interface Point {
  x: number
  y: number
}

interface Reactions {
  /** A mouse moved over it, without holding it. */
  hover: (at: Point) => void
  /** Whether a mouse is on it, and whether anything holds it. */
  touch: (now: { hovered?: boolean; held?: boolean }) => void
  /** Dragged by this many pixels. */
  turn: (x: number, y: number) => void
  /** Pinched around a point, by a factor above 1 to come closer. */
  zoom: (around: Point, by: number) => void
  /** Pressed and let go in one place. */
  press: (at: Point) => void
}

/** What Safari on a Mac sends for a trackpad. Others send a wheel with Ctrl. */
type Pinch = MouseEvent & { scale: number }

/** A finger that moves less than this only presses. */
const SLOP = 5

/** Turns fingers, mice and trackpads into what they do to the earth. */
export function trackHands(
  stage: HTMLElement,
  { hover, touch, turn, zoom, press }: Reactions,
  signal: AbortSignal
) {
  const fingers = new Map<number, Point>()
  let start: Point = { x: 0, y: 0 }
  let dragged = false

  const within = ({ clientX, clientY }: MouseEvent): Point => {
    const { left, top } = stage.getBoundingClientRect()
    return { x: clientX - left, y: clientY - top }
  }
  /** The middle of the first two fingers, and how far apart they are. */
  function grip() {
    const [a = start, b = a] = fingers.values()
    const spread = Math.hypot(a.x - b.x, a.y - b.y)
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, spread }
  }

  function down(event: PointerEvent) {
    // A second finger is a pinch, however little it moves.
    dragged = fingers.size > 0
    start = within(event)
    fingers.set(event.pointerId, start)
    touch({ held: true })
  }
  function move(event: PointerEvent) {
    const at = within(event)
    touch({ hovered: event.pointerType !== 'touch' })
    if (!fingers.has(event.pointerId)) {
      hover(at)
      return
    }
    if (!dragged && Math.hypot(at.x - start.x, at.y - start.y) < SLOP) return
    if (!dragged) stage.setPointerCapture(event.pointerId)
    dragged = true
    const before = grip()
    fingers.set(event.pointerId, at)
    const after = grip()
    turn(after.x - before.x, after.y - before.y)
    if (before.spread && after.spread) zoom(after, after.spread / before.spread)
  }
  function release(event: PointerEvent) {
    if (!fingers.delete(event.pointerId) || fingers.size) return
    touch({ held: false })
    if (event.type === 'pointerup' && !dragged) press(within(event))
  }

  const options = { signal }
  stage.addEventListener('pointerdown', down, options)
  stage.addEventListener('pointermove', move, options)
  stage.addEventListener('pointerup', release, options)
  stage.addEventListener('pointercancel', release, options)
  stage.addEventListener(
    'pointerleave',
    () => touch({ hovered: false }),
    options
  )

  // Without this, the browser would zoom the whole page.
  const loud = { signal, passive: false }
  stage.addEventListener(
    'wheel',
    (event) => {
      if (!event.ctrlKey) return
      event.preventDefault()
      zoom(within(event), Math.exp(-event.deltaY / 100))
    },
    loud
  )
  let scale = 1
  const pinch = (event: Event) => {
    event.preventDefault()
    const { scale: now } = event as Pinch
    // Fingers on a screen send both, and have been counted.
    if (event.type === 'gesturechange' && !fingers.size)
      zoom(within(event as Pinch), now / scale)
    scale = now
  }
  stage.addEventListener('gesturestart', pinch, loud)
  stage.addEventListener('gesturechange', pinch, loud)
}
