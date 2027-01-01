import { STACK, type Tool } from '@/content/stack'
import { MARKS } from '@/content/stack-marks'

import { Ink, Lit } from './lit'
import { External, PANEL, QUIET, Section } from './parts'

function ToolLink({ tool }: { tool: Tool }) {
  const { viewBox, paths } = MARKS[tool.name]
  const [, , width = 0, height = 0] = viewBox.split(' ').map(Number)
  return (
    <External
      href={tool.href}
      className={`${PANEL} grid h-full grid-cols-[2.25rem_1fr] gap-x-5 px-6 py-7 md:px-8`}
    >
      <svg
        aria-hidden="true"
        viewBox={viewBox}
        fillRule="evenodd"
        className="h-8 w-full fill-current"
      >
        <Lit width={width} height={height}>
          {paths.map((path) => (
            <path key={path} d={path} />
          ))}
        </Lit>
      </svg>
      <span>
        <span className="display flex min-h-8 items-center text-xl">
          <Ink>{tool.name}</Ink>
        </span>
        <span
          className={`${QUIET} mt-2 block max-w-[54ch] text-sm/relaxed text-pretty`}
        >
          {tool.detail}
        </span>
      </span>
    </External>
  )
}

/** The tools behind the work, and what each one is for. */
export function Stack() {
  return (
    <Section id="stack" title="Stack">
      <ul className="border">
        {STACK.map((shelf) => (
          <li key={shelf.name} className="group/shelf border-b last:border-b-0">
            <h3 className="display bg-black/85 px-6 pt-12 pb-6 text-3xl group-first/shelf:pt-20 md:px-8 md:text-4xl md:group-first/shelf:pt-28">
              <Ink>{shelf.name}</Ink>
            </h3>
            <ul
              aria-label={shelf.name}
              className="grid gap-px border-t bg-white/20 sm:grid-cols-2 xl:grid-cols-3"
            >
              {shelf.tools.map((tool) => (
                <li key={tool.name} className="bg-black">
                  <ToolLink tool={tool} />
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </Section>
  )
}
