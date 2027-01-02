import { type Atlas, ATLASES } from '@/content/places'

import { Ink } from './lit'
import { Numbers } from './numbers'
import { Section } from './section'

const Tabs = () => (
  <div
    role="tablist"
    aria-label="Places"
    class="grid grid-cols-3 gap-px border-b bg-white/20 noscript:hidden"
  >
    {ATLASES.map(({ id, name }, index) => (
      <button
        type="button"
        role="tab"
        id={`${id}-tab`}
        aria-controls={id}
        aria-selected={String(index === 0)}
        tabindex={index === 0 ? 0 : -1}
        class="flip quiet display aria-selected:text-foreground bg-black px-3 py-5 text-base aria-selected:hover:text-black md:text-xl"
      >
        {name}
      </button>
    ))}
  </div>
)

/** The names float over the globe, which `globe/labels.ts` arranges. */
const Stage = () => (
  <div data-globe aria-hidden="true" class="globe">
    <canvas />
    {ATLASES.flatMap(({ places }) => places).map(({ name }) => (
      <span data-place={name} class="globe-label">
        <span>{name}</span>
      </span>
    ))}
  </div>
)

const LIST = new Intl.ListFormat('en')

/** The names are for screen readers, and for everyone when there is no globe. */
const Panel = ({ atlas, open }: { atlas: Atlas; open: boolean }) => (
  <div
    role="tabpanel"
    id={atlas.id}
    aria-labelledby={`${atlas.id}-tab`}
    // Searching the page opens the one with the match.
    hidden={!open && 'until-found'}
    class="noscript:[content-visibility:visible]"
  >
    <div class="flex flex-col gap-8 border-t bg-black p-(--pad)">
      <h3 class="display hidden text-xl noscript:block">{atlas.name}</h3>
      <div class="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
        <dl class="flex flex-wrap gap-6 md:gap-x-10">
          {atlas.stats.map(([value, what]) => (
            <div class="flex flex-col-reverse gap-3">
              <dt class="text-muted-foreground trim text-xs md:text-sm">
                {what}
              </dt>
              <dd class="display trim text-3xl md:text-4xl">
                <Ink>
                  <Numbers>{value}</Numbers>
                </Ink>
              </dd>
            </div>
          ))}
        </dl>
        <p class="trim max-w-[54ch] leading-relaxed text-pretty">
          <Numbers>{atlas.detail}</Numbers>
        </p>
      </div>
      <p class="quiet trim sr-only max-w-[80ch] text-sm leading-relaxed text-pretty group-has-[[data-globe][hidden]]/atlas:not-sr-only noscript:not-sr-only">
        The places are {LIST.format(atlas.places.map(({ name }) => name))}.
      </p>
    </div>
  </div>
)

export const Places = () => (
  <Section id="places" title="Places">
    <div data-atlas class="group/atlas @container border">
      <Tabs />
      <Stage />
      {ATLASES.map((atlas, index) => (
        <Panel atlas={atlas} open={index === 0} />
      ))}
    </div>
  </Section>
)
