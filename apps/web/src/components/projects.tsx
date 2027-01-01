import { SHOTS } from '@/content/shots'
import { type Project, PROJECTS, SITE } from '@/content/site'

import { Arrow, External, INLINE_LINK, PANEL, QUIET, Section } from './parts'
import { Shot } from './shot'

const pictured = PROJECTS.filter((project) => project.shot)
const rest = PROJECTS.filter((project) => !project.shot)

function Entry({ project }: { project: Project }) {
  const { name, href, detail, shot } = project
  const content = (
    <>
      <span
        className={`flex grow flex-col gap-3 p-6 md:px-10 md:py-8 ${shot ? 'pt-10 md:pt-14' : ''}`}
      >
        <span className="flex items-start justify-between gap-6">
          <span className={`display ${shot ? 'text-2xl' : 'text-xl'}`}>
            {name}
          </span>
          {href && <Arrow small />}
        </span>
        <span
          className={`${href ? QUIET : 'text-muted-foreground'} max-w-[54ch] text-sm leading-relaxed text-pretty`}
        >
          {detail}
        </span>
      </span>
      {shot && <Shot shot={SHOTS[shot]} />}
    </>
  )
  return href ? (
    <External href={href} className={`${PANEL} flex h-full flex-col`}>
      {content}
    </External>
  ) : (
    <div className="flex h-full flex-col bg-black/85">{content}</div>
  )
}

/** Two projects with something to look at, and a short entry for the others. */
export function Projects() {
  return (
    <Section id="projects" title="Side quests">
      <ul className="grid gap-px border bg-white/20 md:grid-cols-2">
        {pictured.map((project) => (
          <li key={project.name} className="bg-black">
            <Entry project={project} />
          </li>
        ))}
      </ul>
      <ul className="grid gap-px border border-t-0 bg-white/20 md:grid-cols-2 xl:grid-cols-3">
        {rest.map((project) => (
          <li key={project.name} className="bg-black">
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
