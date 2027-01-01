import { JOBS, PREVIOUS_JOBS, SITE } from '@/content/site'

import { Arrow, External, Section } from './parts'

const row =
  'group relative bg-black/75 transition-colors hover:bg-transparent focus-visible:bg-transparent max-lg:hover:bg-black'

export function Work() {
  return (
    <Section id="work" title="Work">
      <ul className="border">
        {JOBS.map((job) => (
          <li key={job.name} className="border-b last:border-b-0">
            <External
              href={job.href}
              data-slab="row"
              className={`${row} grid items-end gap-x-10 gap-y-6 px-6 pt-16 pb-8 md:grid-cols-[1.3fr_1fr] md:px-10 md:pt-24 md:pb-10`}
            >
              <span className="display text-[clamp(3rem,1.5rem+6vw,7rem)]">
                {job.name}
              </span>
              <span className="flex items-end justify-between gap-6">
                <span className="max-w-[34ch] text-lg/snug text-pretty md:text-xl/snug">
                  <span className="text-muted-foreground mb-2 block font-mono text-sm">
                    {job.role}
                  </span>
                  {job.detail}
                </span>
                <Arrow />
              </span>
            </External>
          </li>
        ))}
      </ul>

      <h3
        data-quiet
        className="text-muted-foreground mt-20 mb-6 text-2xl md:text-3xl"
      >
        Before that, software roles at
      </h3>
      <ul className="grid border md:grid-cols-3">
        {PREVIOUS_JOBS.map((job) => (
          <li
            key={job.name}
            className="border-b last:border-b-0 md:border-r md:border-b-0 md:last:border-r-0"
          >
            <External
              href={job.href}
              data-slab="row"
              className={`${row} flex items-end justify-between gap-4 px-6 pt-16 pb-6 md:h-56 md:px-8`}
            >
              <span className="display text-[clamp(2rem,1.2rem+1.8vw,3.25rem)]">
                {job.name}
              </span>
              <Arrow />
            </External>
          </li>
        ))}
      </ul>
      <p data-quiet className="text-muted-foreground mt-6 text-lg">
        This site and a few other projects are{' '}
        <External
          href={SITE.source.replace('/grantburry.com', '')}
          className="decoration-primary hover:text-primary text-white underline decoration-2 underline-offset-4"
        >
          on GitHub
        </External>
        .
      </p>
    </Section>
  )
}
