import { PROJECT_MARKS } from '@/content/project-marks'
import { SHOTS } from '@/content/shots'
import { type Project, PROJECTS, SITE } from '@/content/site'
import { slug } from '@/lib/text'

import { Arrow, Icon } from './icon'
import { Ink } from './lit'
import { Mark } from './mark'
import { Numbers } from './numbers'
import { External, Panel } from './panel'
import { Section } from './section'
import { Shot } from './shot'
import { TwoSided } from './two-sided'

type Look = 'large' | 'wide' | 'small'

/** The first two are bigger, so that every row is full at one, two and three columns. */
const BIG: readonly Look[] = ['large', 'wide']

const CARDS: Record<Look, string> = {
  large: 'grid lg:grid-cols-2',
  // Two columns from where `NARROW` ends, which keeps it in the shape of its back.
  wide: 'flex h-full flex-col min-[34rem]:grid min-[34rem]:grid-cols-2 md:grid-cols-[5fr_7fr]',
  small: 'flex h-full flex-col'
}

const CELLS: Record<Look, string> = {
  large: 'col-span-full',
  wide: 'md:max-xl:col-span-full xl:col-span-4',
  small: 'xl:col-span-2'
}

interface EntryProps {
  project: Project
  look: Look
}

function Entry({ project, look }: EntryProps) {
  const { name, href, when, detail, shot, back } = project
  const mark = PROJECT_MARKS[name]
  const large = look === 'large'
  return (
    <Panel href={href} class={CARDS[look]}>
      <span
        class={[
          'flex grow flex-col gap-5 p-(--pad)',
          large && 'lg:justify-between'
        ]}
      >
        <span class="flex items-start justify-between gap-6">
          <span
            class={[
              'flex items-center gap-[0.5em] display',
              large ? 'text-[1.75rem] md:text-4xl' : 'text-xl'
            ]}
          >
            <span
              class={[
                'flex h-[1.5em] shrink-0 items-center',
                // So that the names in a column start at the same place.
                !large && 'w-[1.6em]'
              ]}
            >
              <Mark
                mark={mark}
                lit={`quest-${slug(name)}`}
                class="w-auto"
                style={{ height: `${mark.size * 1.4}em` }}
              />
            </span>
            <span class="trim">
              <Ink>{name}</Ink>
            </span>
          </span>
          {href && <Arrow small />}
          {back && (
            <Icon
              name="turn"
              viewBox="24 24 208 192"
              class="size-4 shrink-0 quiet noscript:hidden"
            />
          )}
        </span>
        <span class="flex max-w-[54ch] flex-col gap-5 text-sm leading-relaxed text-pretty quiet">
          <span class="trim">
            <Numbers>{when}</Numbers>
          </span>
          <span class="trim">
            <Numbers>{detail}</Numbers>
          </span>
        </span>
      </span>
      {/* Keeps its shape, so that the pictures in a row line up. */}
      <span class="grid shrink-0">
        <Shot shot={SHOTS[shot]} />
      </span>
    </Panel>
  )
}

/** Fills the card, with the words on one line where there is room for it. */
const Back = ({ detail, shot }: NonNullable<Project['back']>) => (
  <div class="grid h-full grid-rows-[minmax(0,1fr)_auto] bg-white">
    <Shot shot={SHOTS[shot]} />
    <p class="border-t border-black/15 px-(--pad) py-5 text-sm leading-relaxed text-pretty text-black">
      <span class="trim">{detail}</span>
    </p>
  </div>
)

export const Projects = () => (
  <Section id="projects" title="Side quests">
    <ul class="grid gap-px border bg-white/20 md:grid-cols-2 xl:grid-cols-6">
      {PROJECTS.map((project, index) => {
        const look = BIG[index] ?? 'small'
        const entry = <Entry project={project} look={look} />
        return (
          <li class={['bg-black', CELLS[look]]}>
            {project.back ? (
              <TwoSided name={project.name} back={<Back {...project.back} />}>
                {entry}
              </TwoSided>
            ) : (
              entry
            )}
          </li>
        )
      })}
    </ul>
    <p class="mt-8 w-fit text-muted-foreground scrim">
      This site and the rest of my open source work are{' '}
      <External href={SITE.profile} class="inline-link">
        on GitHub
      </External>
      .
    </p>
  </Section>
)
