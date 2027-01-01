import { Fragment } from 'react'

import { type Graph, type Link, STACK, type Tool } from '@/content/stack'
import { MARKS } from '@/content/stack-marks'

import { Ink, Lit } from './lit'
import { Numbers } from './numbers'
import { External, PANEL, QUIET, Section } from './parts'

function Mark({ name, className }: { name: Link['name']; className: string }) {
  const { viewBox, paths } = MARKS[name]
  const [, , width = 0, height = 0] = viewBox.split(' ').map(Number)
  return (
    <svg
      aria-hidden="true"
      viewBox={viewBox}
      fillRule="evenodd"
      className={`fill-current ${className}`}
    >
      <Lit width={width} height={height}>
        {paths.map((path) => (
          <path key={path} d={path} />
        ))}
      </Lit>
    </svg>
  )
}

function ToolLink({ tool }: { tool: Tool }) {
  return (
    <External
      href={tool.href}
      className={`${PANEL} grid h-full grid-cols-[2.25rem_1fr] gap-x-5 p-(--pad)`}
    >
      <Mark name={tool.name} className="h-8 w-full" />
      <span>
        <span className="display flex min-h-8 items-center text-xl">
          <Ink>{tool.name}</Ink>
        </span>
        <span
          className={`${QUIET} trim mt-3 block max-w-[54ch] text-sm/relaxed text-pretty`}
        >
          <Numbers>{tool.detail}</Numbers>
        </span>
      </span>
    </External>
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

/** One tool on top, and lines of light to each of those it drives. */
function Fan({ graph: { name, detail, hub, agents } }: { graph: Graph }) {
  return (
    <div className="flow-root border-t bg-black/85">
      <p className="text-muted-foreground trim mx-(--pad) mt-(--pad) max-w-[72ch] text-sm/relaxed text-pretty">
        {detail}
      </p>
      <External
        href={hub.href}
        className={`${PANEL} mx-auto mt-(--pad) flex w-fit items-center gap-4 border px-6 py-5 md:gap-5 md:px-8 md:py-6`}
      >
        <Mark name={hub.name} className="h-6 md:h-8" />
        <span className="display text-xl md:text-2xl">
          <Ink>{hub.name}</Ink>
        </span>
      </External>
      <Wires count={agents.length} />
      <ul
        aria-label={name}
        className="grid grid-cols-5 gap-px border-t bg-white/20"
      >
        {agents.map((agent) => (
          <li key={agent.name} className="bg-black">
            <External
              href={agent.href}
              className={`${PANEL} flex h-full flex-col items-center gap-3 px-1 py-6 text-center md:gap-4 md:py-8`}
            >
              <Mark name={agent.name} className="h-7 md:h-9" />
              <span className="display text-[clamp(0.625rem,2.9vw,0.875rem)] md:text-lg xl:text-xl">
                <Ink>{agent.name}</Ink>
              </span>
            </External>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** The tools behind the work, and what each one is for. */
export function Stack() {
  return (
    <Section id="stack" title="Stack">
      <ul className="border">
        {STACK.map((shelf) => (
          <li key={shelf.name} className="group/shelf border-b last:border-b-0">
            <h3 className="bg-black/85 p-(--pad)">
              <span className="display trim block text-3xl md:text-4xl">
                <Ink>{shelf.name}</Ink>
              </span>
            </h3>
            {'hub' in shelf ? (
              <Fan graph={shelf} />
            ) : (
              <ul
                aria-label={shelf.name}
                className="grid gap-px border-t bg-white/20 sm:grid-cols-2 xl:grid-cols-3"
              >
                {shelf.tools.map((tool) => (
                  <li
                    key={tool.name}
                    className="bg-black sm:max-xl:last:odd:col-span-2"
                  >
                    <ToolLink tool={tool} />
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </Section>
  )
}
