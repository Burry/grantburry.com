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

const Panel = ({ atlas, open }: { atlas: Atlas; open: boolean }) => (
  <div
    role="tabpanel"
    id={atlas.id}
    aria-labelledby={`${atlas.id}-tab`}
    // Searching the page opens the one with the match.
    hidden={!open && 'until-found'}
    class="noscript:[content-visibility:visible]"
  >
    <div class="grid gap-x-12 gap-y-8 border-t bg-black p-(--pad) xl:grid-cols-[minmax(19rem,1fr)_2.2fr]">
      <div class="flex flex-col gap-8">
        <h3 class="display hidden text-xl noscript:block">{atlas.name}</h3>
        <dl class="flex flex-wrap gap-x-6 gap-y-6 md:gap-x-8">
          {atlas.stats.map(([value, what]) => (
            <div class="flex flex-col-reverse gap-3">
              <dt class="text-muted-foreground trim text-xs md:text-sm">
                {what}
              </dt>
              <dd class="display trim text-3xl">
                <Ink>
                  <Numbers>{value}</Numbers>
                </Ink>
              </dd>
            </div>
          ))}
        </dl>
        <p class="trim max-w-[62ch] leading-relaxed text-pretty xl:text-sm/relaxed 2xl:text-base/relaxed">
          <Numbers>{atlas.detail}</Numbers>
        </p>
      </div>
      <ul class="names">
        {atlas.places.map(({ name }) => (
          <li>
            <button
              type="button"
              data-find={name}
              aria-pressed="false"
              class="aria-pressed:text-primary"
            >
              {name}
            </button>
          </li>
        ))}
      </ul>
    </div>
  </div>
)

export const Places = () => (
  <Section id="places" title="Places">
    <div data-atlas class="@container border">
      <Tabs />
      <Stage />
      {ATLASES.map((atlas, index) => (
        <Panel atlas={atlas} open={index === 0} />
      ))}
    </div>
  </Section>
)
