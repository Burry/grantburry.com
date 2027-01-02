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

const Entry = ({ project }: { project: Project }) => {
  const { name, href, detail, shot } = project
  const mark = PROJECT_MARKS[name]
  return (
    <Panel href={href} class={shot ? 'grid lg:grid-cols-2' : 'flex h-full'}>
      <span
        class={[
          'flex grow flex-col gap-5 p-(--pad)',
          shot && 'lg:justify-between'
        ]}
      >
        <span class="flex items-start justify-between gap-6">
          <span
            class={[
              'flex items-center gap-[0.5em] display',
              shot ? 'text-[1.75rem] md:text-4xl' : 'text-xl'
            ]}
          >
            <span
              class={[
                'flex h-[1.5em] shrink-0 items-center',
                // So that the names in a column start at the same place.
                !shot && 'w-[1.6em]'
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
        <span class="max-w-[54ch] text-sm leading-relaxed text-pretty quiet trim">
          <Numbers>{detail}</Numbers>
        </span>
      </span>
      {shot && <Shot shot={SHOTS[shot]} />}
    </Panel>
  )
}

export const Projects = () => (
  <Section id="projects" title="Side quests">
    <ul class="grid gap-px border bg-white/20 md:grid-cols-2 xl:grid-cols-3">
      {PROJECTS.map((project) => (
        <li
          class={[
            'bg-black',
            project.shot ? 'col-span-full' : 'md:last:col-span-2'
          ]}
        >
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
