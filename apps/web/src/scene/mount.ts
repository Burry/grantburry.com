import { frame, type Gpu } from 'vgpu'

import { createComparison } from '@/lib/changes'
import { SOFTWARE, withGpu } from '@/lib/gpu'
import { observe, onEnd, watch } from '@/lib/island'
import { createLoop } from '@/lib/loop'
import { clamp, damp, eyeDistance } from '@/lib/math'
import { moves } from '@/lib/motion'
import { keystroke, motionChange, pulse, replay, uncover } from '@/lib/signals'
import { expand } from '@/wordmark/expand'
import { createFollower } from '@/wordmark/follow'
import { LOGO_WIDTH, STACKED } from '@/wordmark/letters'
import { foldedAt, placeWordmark } from '@/wordmark/place'

import { packBars } from './bars'
import { type Canvases, createDisplay } from './display'
import { createScene, type View } from './scene'

/** Keeps the corridor's bright frames off the edges of a page at rest. */
const START = 360
/** The intro, in seconds: the logo lights up, and then it grows. */
const POWER_ON = 0.55
const GROW = 1.9
/** When nothing is left of a pulse, in seconds. */
const OVER = 99
/** The longest step between two frames, in seconds. */
const LONGEST = SOFTWARE ? 0.25 : 0.05

interface Options {
  /** Whether the intro is over, which is only asked when everything is ready. */
  isSettled: () => boolean
  onLost: () => void
}

/** Starts the scene, and tells whether there is a GPU for it. */
export async function mountScene(
  canvases: Canvases,
  { isSettled, onLost }: Options,
  signal: AbortSignal
) {
  const started = await withGpu(
    (gpu, alive) => start(gpu, canvases, isSettled, alive),
    onLost,
    signal
  )
  return started ?? false
}

async function start(
  gpu: Gpu,
  canvases: Canvases,
  isSettled: () => boolean,
  signal: AbortSignal
) {
  const scene = createScene(gpu)
  const display = createDisplay(gpu, canvases, relayout, signal)
  await scene.compile(display.grid.surface, display.wordmark.surface)
  if (signal.aborted) return false

  const root = document.documentElement
  const stacked = matchMedia(STACKED)
  const fold = createFollower()
  const flight = createFollower()
  const spellsAnew = createComparison()
  const looksAnew = createComparison()
  const middle = () => {
    const { width, height } = display.layout.page
    return { x: width / 2, y: height / 2 }
  }
  const pointer = { ...middle(), pull: 0, seen: false }
  const eye = middle()
  const shell: Pick<View['pulse'], 'age' | 'color'> = {
    age: OVER,
    color: [1, 1, 1]
  }
  let time = 0
  let introTime = isSettled() ? Infinity : 0
  let energy = 0
  /** The canvas of the letters is empty, or out of date. */
  let stale = true
  /** They are on the screen, or close to it. */
  let legible = true

  /** Spells out the flat wordmark, which stays a gb for as long as it shows. */
  function finishIntro() {
    if (root.dataset.intro !== 'done') root.dataset.intro = 'done'
  }

  /** What follows the page does so evenly, or goes there at once. */
  const follow = (
    follower: ReturnType<typeof createFollower>,
    to: number,
    dt: number
  ) => (moves() ? follower.step(to, dt) : follower.jump(to))

  /** Where the letters are, and how much is spelled out. */
  function spell(dt: number, top: number) {
    const { logo, home, dock, top: topOfPage } = display.find()
    if (logo) {
      const scale = logo.width / LOGO_WIDTH
      return { x: logo.x, y: logo.y, scale, progress: 0 }
    }
    if (!home) return
    const target = foldedAt(Math.max(0, scrollY), display.layout.page.height)
    const folded = follow(fold, target, dt)
    root.toggleAttribute('data-docked', folded >= 1)
    return placeWordmark({
      home: { x: home.x, y: top + home.y - topOfPage, width: home.width },
      dock,
      stacked: stacked.matches,
      folded,
      grown: clamp((introTime - POWER_ON) / GROW)
    })
  }

  /** Moves everything that depends on time, or takes it to its end. */
  function advance(dt: number) {
    const { x, y } = middle()
    if (!moves()) {
      introTime = Infinity
      shell.age = OVER
      energy = 0
      pointer.pull = 0
      Object.assign(eye, { x, y })
      return
    }
    time += dt
    introTime += dt
    shell.age += dt
    energy = damp(energy, 0, 2.5, dt)
    pointer.pull = damp(pointer.pull, pointer.seen ? 1 : 0, 3, dt)
    eye.x = damp(eye.x, x + (pointer.x - x) * 0.22, 3, dt)
    eye.y = damp(eye.y, y + (pointer.y - y) * 0.22, 3, dt)
  }

  /** The blocks in the page look from the same place as the scene. */
  function shareEye() {
    const { x: left, y: top } = middle()
    const x = Math.round(eye.x - left)
    const y = Math.round(eye.y - top)
    if (!looksAnew([x, y])) return
    const style = document.querySelector<HTMLElement>('[data-slabs]')?.style
    style?.setProperty('--eye-x', `${x}px`)
    style?.setProperty('--eye-y', `${y}px`)
  }

  /** The next picture of the letters, if it would be another one. */
  function spellOut(view: View, dt: number) {
    const { strip } = display.layout
    const { top } = canvases.wordmark.getBoundingClientRect()
    const place = spell(dt, top)
    const flat = 1 - clamp(introTime / POWER_ON)
    // The scene starts where the corridor does, which can be above the screen.
    const lift = display.box.getBoundingClientRect().top
    if (!spellsAnew([place, flat, top, lift, eye]) && !stale) return
    stale = false
    const poses = place ? expand(place.progress, stacked.matches) : []
    const { x = 0, y = lift, scale = 1 } = place ?? {}
    return {
      view,
      crop: { x: 0, y: top - lift, width: view.width, ...strip },
      bars: packBars(poses, { x, y: y - lift, scale }, flat)
    }
  }

  function draw(passed: number) {
    // Nobody can see it behind a terminal that fills the screen.
    if ('covered' in root.dataset) return false
    const { page, reach } = display.layout
    const { width, height } = page
    // With forced colors, the page has the flat wordmark instead.
    root.toggleAttribute('data-gpu', height > 0)
    if (height === 0) {
      finishIntro()
      return false
    }

    const dt = Math.min(passed, LONGEST)
    advance(dt)
    if (introTime >= POWER_ON + GROW) finishIntro()
    shareEye()
    const { peak } = display.grid
    const scrolled = follow(flight, scrollY / height, dt)
    const view: View = {
      time: time + 12,
      width,
      height,
      eye: { ...eye, z: eyeDistance(width, height) },
      brightness: 1 - 0.35 * clamp(scrolled),
      pointer,
      energy,
      travel: START + time * 26 + scrolled * height * 1.4,
      twist: 0.26 * Math.sin(scrolled * 1.15),
      pulse: { x: width / 2, y: height, z: 0, ...shell },
      peak
    }
    // Below the hero, the corridor leaves the bright light to the content.
    const corridor = { ...view, peak: 1 + (peak - 1) * (1 - clamp(scrolled)) }

    // Asking the page where something is costs time, so only ask when it shows.
    const spelling = legible ? spellOut(view, dt) : undefined

    frame(gpu, (encoder) => {
      scene.grid(encoder, display.grid.surface, corridor, {
        ...reach,
        density: display.density
      })
      if (spelling) scene.wordmark(encoder, display.wordmark.surface, spelling)
    })
    if (!moves()) return false
    if (!SOFTWARE) void display.keepUp()
    return true
  }

  const invalidate = createLoop(draw, signal)
  function redraw() {
    stale = true
    invalidate()
  }
  function relayout() {
    display.fit()
    redraw()
  }
  // Safari calls for this all the time while its controls move.
  function resize() {
    if (display.fit()) redraw()
  }
  const quiet = { signal, passive: true }
  observe(new ResizeObserver(resize), [display.box, canvases.grid], signal)
  const read = (near: boolean) => {
    legible = near
    invalidate()
  }
  watch(canvases.wordmark, read, signal, '50% 0px')
  window.addEventListener('resize', resize, { signal })
  window.addEventListener('scroll', invalidate, quiet)
  window.addEventListener(
    'pointermove',
    ({ pointerType, clientX, clientY }) => {
      if (pointerType === 'touch') return
      Object.assign(pointer, { x: clientX, y: clientY, seen: true })
      invalidate()
    },
    quiet
  )
  document.addEventListener(
    'pointerleave',
    () => {
      pointer.seen = false
      invalidate()
    },
    { signal }
  )

  motionChange.on(redraw, signal)
  uncover.on(invalidate, signal)
  pulse.on((color) => {
    shell.age = 0
    shell.color = color === 'red' ? [1, 0, 0] : [1, 1, 1]
    invalidate()
  }, signal)
  keystroke.on(() => {
    energy = Math.min(1, energy + 0.3)
    invalidate()
  }, signal)
  replay.on(() => {
    introTime = 0
    invalidate()
  }, signal)
  onEnd(signal, () => {
    delete root.dataset.gpu
    finishIntro()
  })

  invalidate()
  return true
}
