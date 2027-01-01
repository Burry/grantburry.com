import { SHOTS } from '@/content/shots'
import { type Project, PROJECTS, SITE } from '@/content/site'

import { Arrow } from './icon'
import { Ink } from './lit'
import { Numbers } from './numbers'
import { External, Panel } from './panel'
import { Section } from './section'
import { Shot } from './shot'

const Entry = ({ project }: { project: Project }) => {
  const { name, href, detail, shot } = project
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
            class={['display trim', shot ? 'text-3xl md:text-4xl' : 'text-xl']}
          >
            <Ink>{name}</Ink>
          </span>
          {href && <Arrow small />}
        </span>
        <span class="quiet trim max-w-[54ch] text-sm leading-relaxed text-pretty">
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
    <p class="scrim text-muted-foreground mt-8 w-fit">
      This site and the rest of my open source work are{' '}
      <External href={SITE.profile} class="inline-link">
        on GitHub
      </External>
      .
    </p>
  </Section>
)
