import type { Style } from '@workspace/html/elements'

import {
  type Graph,
  type Link,
  STACK,
  type Tool,
  toolsOf
} from '@/content/stack'
import { MARKS } from '@/content/stack-marks'
import { slug } from '@/lib/text'
import { placesOf } from '@/pile/drop'

import { Icon } from './icon'
import { Ink } from './lit'
import { Mark } from './mark'
import { Numbers } from './numbers'
import { External } from './panel'
import { Section } from './section'
import { Wires } from './wires'

interface SeatProps {
  name: string
  /** Sets how wide the block gets there. */
  class: string
}

/** Where a block goes when someone picks it up. */
const Seat = ({ name, class: className }: SeatProps) => (
  <span
    data-seat={name}
    aria-hidden="true"
    class={['block aspect-square shrink-0', className]}
  />
)

const address = (href: string) =>
  href.replace(/^https:\/\/(www\.)?/u, '').replace(/\/$/u, '')

const Detail = ({ tool, shelf }: { tool: Tool; shelf: string }) => (
  <article class="pile-detail">
    <div class="flex max-w-4xl flex-col gap-7 @min-[34rem]:flex-row @min-[34rem]:items-center @min-[34rem]:gap-8 @4xl:gap-14">
      <Seat name={tool.name} class="w-24 @min-[34rem]:w-36 @4xl:w-52" />
      <div>
        <p class="text-sm text-muted-foreground trim">{shelf}</p>
        <h3 class="mt-5 display text-4xl trim @4xl:mt-6 @4xl:text-6xl">
          <Ink>{tool.name}</Ink>
        </h3>
        <p class="mt-6 max-w-[46ch] text-base/relaxed text-pretty trim @4xl:mt-8 @4xl:text-lg/relaxed">
          <Numbers>{tool.detail}</Numbers>
        </p>
        <p class="mt-6 text-sm trim @4xl:mt-8">
          <External href={tool.href} class="wrap-anywhere inline-link">
            {address(tool.href)}
          </External>
        </p>
      </div>
    </div>
  </article>
)

const Name = ({ tool, class: className }: { tool: Link; class: string }) => (
  <External
    href={tool.href}
    class={[
      'display underline decoration-white/40 decoration-1 underline-offset-4 hover:text-primary focus-visible:text-primary',
      className
    ]}
  >
    <Ink>{tool.name}</Ink>
  </External>
)

/** One tool on top, and lines of light to each of those it drives. */
const Diagram = ({ graph: { detail, hub, agents } }: { graph: Graph }) => (
  <article class="pile-detail">
    <div class="w-full max-w-4xl">
      <h3 class="sr-only">{hub.name} and the harnesses it drives</h3>
      <div class="relative mx-auto w-fit">
        <Seat name={hub.name} class="w-14 @4xl:w-20" />
        <Name
          tool={hub}
          class="absolute top-1/2 left-full ml-4 -translate-y-1/2 text-xl whitespace-nowrap @4xl:ml-6 @4xl:text-3xl"
        />
      </div>
      <div class="-mx-3 @min-[22rem]:mx-0">
        <Wires count={agents.length} />
        <ul class="grid grid-cols-5">
          {agents.map((agent) => (
            <li class="flex flex-col items-center gap-3 text-center @4xl:gap-4">
              <Seat name={agent.name} class="w-11 @4xl:w-16" />
              <Name
                tool={agent}
                class="text-[clamp(0.5625rem,2.9vw,0.875rem)] @4xl:text-lg"
              />
            </li>
          ))}
        </ul>
      </div>
      <p class="mx-auto mt-7 max-w-[68ch] text-sm/relaxed text-pretty trim @4xl:mt-10 @4xl:text-base/relaxed">
        {detail}
      </p>
    </div>
  </article>
)

const TOOLS = STACK.flatMap(toolsOf)
const PLACES = placesOf(TOOLS.length).toReversed()

/** In a tidy pile until there is some gravity, with the last one at the bottom. */
function placeOf(tool: Link): Style {
  const { column = 0, level = 0 } = PLACES[TOOLS.indexOf(tool)] ?? {}
  return { '--column': column, '--level': level }
}

const Block = ({ tool }: { tool: Link }) => (
  <button
    type="button"
    aria-label={tool.name}
    aria-pressed="false"
    tabindex={tool === TOOLS[0] ? 0 : -1}
    data-block={tool.name}
    style={placeOf(tool)}
    class="group block-face"
  >
    <Mark mark={MARKS[tool.name]} lit={`block-${slug(tool.name)}`} />
  </button>
)

/** What `islands/stack.ts` shows while a block is picked up. */
function Controls() {
  const look =
    'flex h-full shrink-0 items-center gap-3 px-(--pad) transition-colors hover:bg-white hover:text-black focus-visible:bg-white focus-visible:text-black'
  return (
    <div
      hidden
      data-controls
      class="absolute inset-x-0 bottom-0 flex h-14 border-t bg-black text-sm"
    >
      <button
        type="button"
        aria-label="Back to the stack"
        data-back
        class={look}
      >
        <Icon name="back" class="size-4" />
        Back
      </button>
      <button
        type="button"
        aria-label="Previous tool"
        data-turn="-1"
        class={[look, 'ml-auto border-l']}
      >
        <Icon name="left" class="size-4" />
      </button>
      <button
        type="button"
        aria-label="Next tool"
        data-turn="1"
        class={[look, 'border-l']}
      >
        <Icon name="right" class="size-4" />
      </button>
    </div>
  )
}

/**
 * The tools behind the work, as a pile in which everything rests on what is
 * below it. Picking one up shows what it is for.
 */
export const Stack = () => (
  <Section id="stack" title="Stack">
    <div class="@container">
      <div class="pile border bg-black/85">
        <canvas
          aria-hidden="true"
          class="pointer-events-none absolute inset-0 size-full"
        />
        <p class="pile-hint text-sm/relaxed text-pretty text-muted-foreground trim">
          Everything I ship rests on whatever is underneath it, starting with
          the tools on my desk. Open one to see what I use it for, or pick it up
          and throw it at the rest.
        </p>
        <div aria-live="polite">
          {STACK.map((shelf) =>
            'hub' in shelf ? (
              <Diagram graph={shelf} />
            ) : (
              shelf.tools.map((tool) => (
                <Detail tool={tool} shelf={shelf.name} />
              ))
            )
          )}
        </div>
        <div role="group" aria-label="Stack" class="contents">
          {STACK.map((shelf) => (
            <ul aria-label={shelf.name} class="contents">
              {toolsOf(shelf).map((tool) => (
                <li class="contents">
                  <Block tool={tool} />
                </li>
              ))}
            </ul>
          ))}
        </div>
        <Controls />
      </div>
    </div>
  </Section>
)
