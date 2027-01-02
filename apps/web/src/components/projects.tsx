import { PROJECT_MARKS } from '@/content/project-marks'
import { SHOTS } from '@/content/shots'
import { type Project, PROJECTS, SITE } from '@/content/site'
import { slug } from '@/lib/text'

import { Arrow } from './icon'
import { Ink } from './lit'
import { Mark } from './mark'
import { Numbers } from './numbers'
import { External, Panel } from './panel'
import { Section } from './section'
import { Shot } from './shot'

/**
 * The first one with a picture gets a row of its own. The others share theirs,
 * and the last of those is wide where only two fit, so that no row has a gap.
 */
const [lead, ...pictured] = PROJECTS.filter(({ shot }) => shot)
const brief = PROJECTS.filter(({ shot }) => !shot)

interface EntryProps {
  project: Project
  look?: 'large' | 'wide' | undefined
}

function Entry({ project, look }: EntryProps) {
  const { name, href, when, detail, shot } = project
  const mark = PROJECT_MARKS[name]
  const large = look === 'large'
  return (
    <Panel
      href={href}
      class={[
        large ? 'grid lg:grid-cols-2' : 'flex h-full flex-col',
        look === 'wide' && 'md:max-xl:grid md:max-xl:grid-cols-2'
      ]}
    >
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
      {shot && (
        // Keeps its shape, so that the pictures in a row line up.
        <span class="grid shrink-0">
          <Shot shot={SHOTS[shot]} />
        </span>
      )}
    </Panel>
  )
}

export const Projects = () => (
  <Section id="projects" title="Side quests">
    <ul class="grid gap-px border bg-white/20 md:grid-cols-2 xl:grid-cols-6">
      {lead && (
        <li class="col-span-full bg-black">
          <Entry project={lead} look="large" />
        </li>
      )}
      {pictured.map((project, index) => {
        const wide = index % 2 === 0 && index === pictured.length - 1
        return (
          <li
            class={[
              'bg-black xl:col-span-2',
              wide && 'md:max-xl:col-span-full'
            ]}
          >
            <Entry project={project} look={wide ? 'wide' : undefined} />
          </li>
        )
      })}
      {brief.map((project) => (
        <li class="bg-black xl:col-span-3">
          <Entry project={project} />
        </li>
      ))}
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
