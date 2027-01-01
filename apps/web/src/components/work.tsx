import { ARTICLE, JOBS, PREVIOUS_JOBS, SITE } from '@/content/site'

import { CompanyLogo } from './company-logo'
import { Arrow, External, INLINE_LINK, PANEL, QUIET, Section } from './parts'

function Article() {
  return (
    <External
      href={ARTICLE.href}
      className={`${PANEL} grid gap-x-12 gap-y-10 border-t px-6 py-8 md:px-10 md:py-10 xl:grid-cols-[1.15fr_1fr]`}
    >
      <span className="flex flex-col gap-4">
        <span className="display flex items-start justify-between gap-6 text-[clamp(1.75rem,1.2rem+1.6vw,2.75rem)]">
          {ARTICLE.title}
          <span className="xl:hidden">
            <Arrow />
          </span>
        </span>
        <span className={`${QUIET} max-w-[62ch] leading-relaxed text-pretty`}>
          {ARTICLE.detail}
        </span>
      </span>
      <span className="flex items-start justify-between gap-6">
        <span className="flex flex-col gap-4">
          {ARTICLE.results.map(([value, label]) => (
            <span
              key={value}
              className="grid items-baseline gap-x-6 sm:grid-cols-[9.5rem_1fr]"
            >
              <span className="display text-3xl whitespace-nowrap">
                {value}
              </span>
              <span className={`${QUIET} text-sm`}>{label}</span>
            </span>
          ))}
        </span>
        <span className="hidden xl:block">
          <Arrow />
        </span>
      </span>
    </External>
  )
}

export function Work() {
  return (
    <Section id="work" title="Work">
      <ul className="border">
        {JOBS.map((job) => (
          <li key={job.name} className="border-b last:border-b-0">
            <External
              href={job.href}
              className={`${PANEL} grid items-end gap-x-12 gap-y-10 px-6 pt-20 pb-8 md:px-10 md:pt-28 md:pb-10 xl:grid-cols-[1.15fr_1fr]`}
            >
              <CompanyLogo
                name={job.name}
                className="text-[clamp(3.5rem,2rem+5vw,6.5rem)]"
              />
              <span className="flex items-end justify-between gap-6">
                <span className="max-w-[62ch] leading-relaxed text-pretty">
                  <span className={`${QUIET} mb-2 block text-sm`}>
                    {job.when}
                  </span>
                  {job.detail}
                </span>
                <Arrow />
              </span>
            </External>
            {job.name === 'Evolve' && <Article />}
          </li>
        ))}
      </ul>

      <h3 className="display mt-20 mb-6 text-3xl md:text-4xl">Before that</h3>
      <ul className="grid gap-px border bg-white/20 md:grid-cols-2">
        {PREVIOUS_JOBS.map((job) => (
          <li key={job.name} className="bg-black">
            <External
              href={job.href}
              className={`${PANEL} flex h-full flex-col justify-between gap-16 px-6 pt-10 pb-8 md:px-10`}
            >
              <span className="flex items-start justify-between gap-6">
                <CompanyLogo
                  name={job.name}
                  className="text-[clamp(2.75rem,2rem+1.5vw,3.75rem)]"
                />
                <Arrow />
              </span>
              <span className="max-w-[54ch] leading-relaxed text-pretty">
                <span className={`${QUIET} mb-2 block text-sm`}>
                  {job.when}
                </span>
                {job.detail}
              </span>
            </External>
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
