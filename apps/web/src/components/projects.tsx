import { SHOTS } from '@/content/shots'
import { type Project, PROJECTS } from '@/content/site'

import { Arrow, External, PANEL, QUIET, Section } from './parts'
import { Shot } from './shot'

const row =
  'grid items-baseline gap-x-12 gap-y-4 px-6 py-8 md:px-10 md:py-10 xl:grid-cols-[1.15fr_1fr]'

function Content({ project }: { project: Project }) {
  return (
    <>
      <span className="display text-[clamp(1.75rem,1rem+3vw,3.75rem)] wrap-anywhere">
        {project.name}
      </span>
      <span className="flex items-end justify-between gap-6">
        <span
          className={`${project.href ? QUIET : 'text-muted-foreground'} max-w-[54ch] leading-relaxed text-pretty`}
        >
          {project.detail}
        </span>
        {project.href && <Arrow />}
      </span>
    </>
  )
}

/** A project with a picture beside it. */
function Pictured({ project }: { project: Project }) {
  return (
    <External href={project.href} className={`${PANEL} grid xl:grid-cols-2`}>
      <span className="flex flex-col justify-between gap-y-4 px-6 py-8 md:px-10 md:py-10">
        <Content project={project} />
      </span>
      <Shot shot={SHOTS.homebridge} />
    </External>
  )
}

export function Projects() {
  return (
    <Section id="projects" title="Side quests">
      <ul className="border">
        {PROJECTS.map((project) => (
          <li
            key={project.name}
            className="border-b bg-black/85 first:pt-10 last:border-b-0 md:first:pt-16"
          >
            {project.name === 'homebridge-smartrent' ? (
              <Pictured project={project} />
            ) : project.href ? (
              <External href={project.href} className={`${PANEL} ${row}`}>
                <Content project={project} />
              </External>
            ) : (
              <div className={`${row} bg-black/85`}>
                <Content project={project} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </Section>
  )
}
