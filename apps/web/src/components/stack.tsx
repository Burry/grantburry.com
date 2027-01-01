import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUUpLeftIcon
} from '@phosphor-icons/react'
import { Button } from '@ui-sdk/react/button'
import { Toggle, ToggleGroup } from '@ui-sdk/react/toggle'
import {
  type CSSProperties,
  Fragment,
  type KeyboardEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from 'react'

import { type Graph, type Link, STACK, type Tool } from '@/content/stack'
import { MARKS } from '@/content/stack-marks'
import { placesOf } from '@/pile/drop'
import { mountPile, type Pile } from '@/pile/mount'

import { Ink, Lit } from './lit'
import { Numbers } from './numbers'
import { External, INLINE_LINK, Section } from './parts'

const SHELVES = STACK.map((shelf) => ({
  name: shelf.name,
  tools: 'hub' in shelf ? [shelf.hub, ...shelf.agents] : shelf.tools
}))
const NAMES = SHELVES.flatMap(({ tools }) => tools.map(({ name }) => name))
const GRAPH = STACK.find((shelf) => 'hub' in shelf)
const HARNESSES = GRAPH ? [GRAPH.hub, ...GRAPH.agents] : []

/** Everything that is picked up along with a tool. */
const withRelated = (name: string | undefined) => {
  if (!name) return []
  return HARNESSES.some((link) => link.name === name)
    ? HARNESSES.map((link) => link.name)
    : [name]
}

function Mark({ name }: { name: Link['name'] }) {
  const { viewBox, paths } = MARKS[name]
  return (
    <svg
      aria-hidden="true"
      viewBox={viewBox}
      fillRule="evenodd"
      className="fill-current"
    >
      <Lit viewBox={viewBox}>
        {paths.map((path) => (
          <path key={path} d={path} />
        ))}
      </Lit>
    </svg>
  )
}

/** Where a picked up block goes, as wide as it gets there. */
function Seat({ name, className }: { name: string; className: string }) {
  return (
    <span
      data-seat={name}
      aria-hidden="true"
      className={`block aspect-square shrink-0 ${className}`}
    />
  )
}

const address = (href: string) =>
  href.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '')

function Detail({
  tool,
  shelf,
  open
}: {
  tool: Tool
  shelf: string
  open: boolean
}) {
  return (
    <article data-open={open || undefined} className="pile-detail">
      <div className="flex max-w-4xl flex-col gap-7 @min-[34rem]:flex-row @min-[34rem]:items-center @min-[34rem]:gap-8 @4xl:gap-14">
        <Seat name={tool.name} className="w-24 @min-[34rem]:w-36 @4xl:w-52" />
        <div>
          <p className="text-muted-foreground trim text-sm">{shelf}</p>
          <h3 className="display trim mt-5 text-4xl @4xl:mt-6 @4xl:text-6xl">
            <Ink>{tool.name}</Ink>
          </h3>
          <p className="trim mt-6 max-w-[46ch] text-base/relaxed text-pretty @4xl:mt-8 @4xl:text-lg/relaxed">
            <Numbers>{tool.detail}</Numbers>
          </p>
          <p className="trim mt-6 text-sm @4xl:mt-8">
            <External
              href={tool.href}
              className={`${INLINE_LINK} wrap-anywhere`}
            >
              {address(tool.href)}
            </External>
          </p>
        </div>
      </div>
    </article>
  )
}

/** Which agent the light goes to next, by column. */
const TURNS = [0, 3, 1, 4, 2]
/** How long a route takes, and how long until the light is on the next part. */
const ROUTE = 2.4
const PART = 0.3

function Wires({ count }: { count: number }) {
  const column = 100 / count
  const starts = (seconds: number) => ({ '--start': `${seconds}s` })
  const trunk = { top: 0, left: '50%', width: 1, height: 'var(--half)' }
  return (
    <div aria-hidden="true" className="wires">
      <span className="wire" style={trunk} />
      <span
        className="wire h-px"
        style={{
          top: 'var(--half)',
          left: `${column / 2}%`,
          right: `${column / 2}%`
        }}
      />
      {Array.from({ length: count }, (_, index) => {
        const at = (index + 0.5) * column
        const away = at - 50
        const start = TURNS.indexOf(index) * ROUTE
        const drop = {
          top: 'var(--half)',
          left: `${at}%`,
          width: 1,
          height: 'var(--half)'
        }
        return (
          <Fragment key={at}>
            <span className="wire" style={drop} />
            <span
              data-way="down"
              className="light"
              style={{ ...trunk, ...starts(start) }}
            />
            {away !== 0 && (
              <span
                data-way={away < 0 ? 'left' : 'right'}
                className="light h-px"
                style={{
                  top: 'var(--half)',
                  left: `${Math.min(at, 50)}%`,
                  width: `${Math.abs(away)}%`,
                  ...starts(start + PART)
                }}
              />
            )}
            <span
              data-way="down"
              className="light"
              style={{ ...drop, ...starts(start + PART * (away ? 2 : 1)) }}
            />
          </Fragment>
        )
      })}
    </div>
  )
}

const LABEL =
  'display hover:text-primary focus-visible:text-primary underline decoration-white/40 decoration-1 underline-offset-4'

/** One tool on top, and lines of light to each of those it drives. */
function Diagram({
  graph: { detail, hub, agents },
  open
}: {
  graph: Graph
  open: boolean
}) {
  return (
    <article data-open={open || undefined} className="pile-detail">
      <div className="w-full max-w-4xl">
        <h3 className="sr-only">{hub.name} and the harnesses it drives</h3>
        <div className="relative mx-auto w-fit">
          <Seat name={hub.name} className="w-14 @4xl:w-20" />
          <External
            href={hub.href}
            className={`${LABEL} absolute top-1/2 left-full ml-4 -translate-y-1/2 text-xl whitespace-nowrap @4xl:ml-6 @4xl:text-3xl`}
          >
            <Ink>{hub.name}</Ink>
          </External>
        </div>
        <div className="-mx-3 @min-[22rem]:mx-0">
          <Wires count={agents.length} />
          <ul className="grid grid-cols-5">
            {agents.map((agent) => (
              <li
                key={agent.name}
                className="flex flex-col items-center gap-3 text-center @4xl:gap-4"
              >
                <Seat name={agent.name} className="w-11 @4xl:w-16" />
                <External
                  href={agent.href}
                  className={`${LABEL} text-[clamp(0.5625rem,2.9vw,0.875rem)] @4xl:text-lg`}
                >
                  <Ink>{agent.name}</Ink>
                </External>
              </li>
            ))}
          </ul>
        </div>
        <p className="trim mx-auto mt-7 max-w-[68ch] text-sm/relaxed text-pretty @4xl:mt-10 @4xl:text-base/relaxed">
          {detail}
        </p>
      </div>
    </article>
  )
}

const places = placesOf(NAMES.length)
/** In a tidy pile, until there is some gravity. The last one is at the bottom. */
const placed = (index: number) => {
  const { column, level } = places[NAMES.length - 1 - index] ?? {
    column: 0,
    level: 0
  }
  return { '--column': column, '--level': level } as CSSProperties
}

const BAR =
  'flex h-full shrink-0 items-center gap-3 px-(--pad) transition-colors hover:bg-white hover:text-black focus-visible:bg-white focus-visible:text-black'

/**
 * The tools behind the work, as a pile in which everything rests on what is
 * below it. Picking one up shows what it is for.
 */
export function Stack() {
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const pile = useRef<Pile>(undefined)
  const [open, setOpen] = useState<string>()
  const related = withRelated(open)
  const held = related.join()

  useEffect(() => {
    if (!root.current || !canvas.current) return
    const mounted = mountPile(root.current, canvas.current)
    pile.current = mounted
    return () => mounted.dispose()
  }, [])

  // The places are part of the detail view, so that has to be there first.
  useLayoutEffect(() => {
    pile.current?.hold(held ? held.split(',') : [])
  }, [held])

  const blockOf = (name: string) =>
    root.current?.querySelector<HTMLElement>(
      `[data-block="${CSS.escape(name)}"]`
    )

  function turn(by: number) {
    if (!open) return
    const index = NAMES.findIndex((name) => name === open)
    let next = index
    // A diagram counts as one.
    do next = (next + by + NAMES.length) % NAMES.length
    while (related.includes(NAMES[next] ?? ''))
    setOpen(NAMES[next])
  }

  function close() {
    if (open) blockOf(open)?.focus({ preventScroll: true })
    setOpen(undefined)
  }

  function press(event: KeyboardEvent) {
    if (!open) return
    if (event.key === 'Escape') {
      event.stopPropagation()
      close()
      return
    }
    // The arrow keys have moved on to another block by now, so that comes next.
    const focused = document.activeElement
    if (focused instanceof HTMLElement && focused.dataset.block)
      setOpen(focused.dataset.block)
  }

  return (
    <Section id="stack" title="Stack">
      <div className="@container">
        <div
          ref={root}
          data-picked={open ? '' : undefined}
          className="pile border bg-black/85"
          onKeyDown={press}
        >
          <canvas
            ref={canvas}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 size-full"
          />
          <p className="pile-hint text-muted-foreground trim text-sm/relaxed text-pretty">
            Everything I ship rests on whatever is underneath it, starting with
            the tools on my desk. Pick one up to see what I use it for, or knock
            the whole thing over.
          </p>
          <div aria-live="polite">
            {STACK.map((shelf) =>
              'hub' in shelf ? (
                <Diagram
                  key={shelf.name}
                  graph={shelf}
                  open={related.length > 1}
                />
              ) : (
                shelf.tools.map((tool) => (
                  <Detail
                    key={tool.name}
                    tool={tool}
                    shelf={shelf.name}
                    open={open === tool.name}
                  />
                ))
              )
            )}
          </div>
          <ToggleGroup
            aria-label="Stack"
            value={open ? [open] : []}
            onValueChange={([name]) => setOpen(name)}
            className="contents"
          >
            {SHELVES.map((shelf) => (
              <ul key={shelf.name} aria-label={shelf.name} className="contents">
                {shelf.tools.map(({ name }) => (
                  <li key={name} className="contents">
                    <Toggle
                      value={name}
                      aria-label={name}
                      data-block={name}
                      style={placed(NAMES.indexOf(name))}
                      className="group block-face"
                    >
                      <Mark name={name} />
                    </Toggle>
                  </li>
                ))}
              </ul>
            ))}
          </ToggleGroup>
          {open && (
            <div className="absolute inset-x-0 bottom-0 flex h-14 border-t bg-black text-sm">
              <Button
                aria-label="Back to the stack"
                className={BAR}
                onClick={close}
              >
                <ArrowUUpLeftIcon aria-hidden="true" className="size-4" />
                Back
              </Button>
              <Button
                aria-label="Previous tool"
                className={`${BAR} ml-auto border-l`}
                onClick={() => turn(-1)}
              >
                <ArrowLeftIcon aria-hidden="true" className="size-4" />
              </Button>
              <Button
                aria-label="Next tool"
                className={`${BAR} border-l`}
                onClick={() => turn(1)}
              >
                <ArrowRightIcon aria-hidden="true" className="size-4" />
              </Button>
            </div>
          )}
        </div>
      </div>
    </Section>
  )
}
