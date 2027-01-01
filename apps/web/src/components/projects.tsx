import { SHOTS } from '@/content/shots'
import { type Project, PROJECTS, SITE } from '@/content/site'

import { Ink } from './lit'
import { Numbers } from './numbers'
import { Arrow, External, INLINE_LINK, PANEL, QUIET, Section } from './parts'
import { Shot } from './shot'

const pictured = PROJECTS.filter((project) => project.shot)
const rest = PROJECTS.filter((project) => !project.shot)

function Entry({ project }: { project: Project }) {
  const { name, href, detail, shot } = project
  const content = (
    <>
      <span
        className={`flex grow flex-col gap-5 p-(--pad) ${shot ? 'lg:justify-between' : ''}`}
      >
        <span className="flex items-start justify-between gap-6">
          <span
            className={`display trim ${shot ? 'text-3xl md:text-4xl' : 'text-xl'}`}
          >
            <Ink>{name}</Ink>
          </span>
          {href && <Arrow small />}
        </span>
        <span
          className={`${href ? QUIET : 'text-muted-foreground'} trim max-w-[54ch] text-sm leading-relaxed text-pretty`}
        >
          <Numbers>{detail}</Numbers>
        </span>
      </span>
      {shot && <Shot shot={SHOTS[shot]} />}
    </>
  )
  const layout = shot ? 'grid lg:grid-cols-2' : 'flex h-full'
  return href ? (
    <External href={href} className={`${PANEL} ${layout}`}>
      {content}
    </External>
  ) : (
    <div className={`bg-black/85 ${layout}`}>{content}</div>
  )
}

/** One project with something to look at, and a short entry for the others. */
export function Projects() {
  return (
    <Section id="projects" title="Side quests">
      <ul className="grid gap-px border bg-white/20 md:grid-cols-2 xl:grid-cols-3">
        {[...pictured, ...rest].map((project) => (
          <li
            key={project.name}
            className={`bg-black ${project.shot ? 'col-span-full' : 'md:last:col-span-2'}`}
          >
            <Entry project={project} />
          </li>
        ))}
      </ul>
      <p className="scrim text-muted-foreground mt-8 w-fit">
        This site and the rest of my open source work are{' '}
        <External
          href={SITE.source.replace('/grantburry.com', '')}
          className={INLINE_LINK}
        >
          on GitHub
        </External>
        .
      </p>
    </Section>
  )
}
