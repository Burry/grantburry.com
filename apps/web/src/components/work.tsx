import type { Child } from '@workspace/html'

import { SHOTS } from '@/content/shots'
import {
  ARTICLE,
  JOB,
  type Job,
  PREVIOUS_JOBS,
  RECOVERY,
  RFI
} from '@/content/site'

import { CompanyLogo } from './company-logo'
import { Arrow } from './icon'
import { Ink } from './lit'
import { Numbers } from './numbers'
import { External, Panel } from './panel'
import { School } from './school'
import { Section } from './section'
import { Shot } from './shot'

/** Something that came out of a job, inside the card of the company. */
const RESULTS: Partial<Record<Job['name'], () => Child>> = {
  Evolve: () => (
    <>
      <Flow />
      <Article />
    </>
  ),
  Fireblocks: () => <Recovery />
}

const Title = ({ children }: { children: string }) => (
  <span class="display trim block text-xl md:text-2xl">
    <Ink>{children}</Ink>
  </span>
)

/** The flow itself, over the address where anyone can try it. */
const Flow = () => (
  <Panel href={RFI} class="block">
    <Shot shot={SHOTS.evolve} />
    <span class="flex items-start justify-between gap-6 p-(--pad)">
      <span class="trim block text-sm">{new URL(RFI).host}</span>
      <Arrow small />
    </span>
  </Panel>
)

const Article = () => (
  <Panel
    href={ARTICLE.href}
    class="flex flex-col gap-(--pad) border-t p-(--pad)"
  >
    <span class="flex items-start justify-between gap-6">
      <span class="flex flex-col gap-5">
        <Title>{ARTICLE.title}</Title>
        <span class="quiet trim max-w-[62ch] text-sm/relaxed text-pretty">
          {ARTICLE.detail}
        </span>
      </span>
      <Arrow small />
    </span>
    <span class="grid gap-x-8 gap-y-6 sm:grid-cols-3">
      {ARTICLE.results.map(([value, label]) => (
        <span class="flex flex-col gap-3">
          <span class="display trim text-3xl whitespace-nowrap">
            <Ink>
              <Numbers>{value}</Numbers>
            </Ink>
          </span>
          <span class="quiet trim text-sm">{label}</span>
        </span>
      ))}
    </span>
  </Panel>
)

/** The part of the Fireblocks work that anyone can read. */
const Recovery = () => (
  <Panel href={RECOVERY.href} class="block">
    <Shot shot={SHOTS.fireblocks} />
    <span class="flex items-start justify-between gap-6 p-(--pad)">
      <span class="flex flex-col gap-5">
        <Title>{RECOVERY.name}</Title>
        <span class="quiet trim block max-w-[62ch] text-sm/relaxed text-pretty">
          {RECOVERY.detail}
        </span>
      </span>
      <Arrow small />
    </span>
  </Panel>
)

/** One card for each company, with what came out of it next to who it is. */
function Company({ job }: { job: Job }) {
  const { name, href, when, detail, shot, small } = job
  const Results = RESULTS[name]
  const logo = (
    <CompanyLogo name={name} class="text-[clamp(2.75rem,2rem+1.5vw,3.5rem)]" />
  )
  return (
    <article
      class={[
        'grid grid-cols-1 border bg-black/85',
        small
          ? 'content-between'
          : 'md:col-span-2 xl:grid-cols-[minmax(19rem,1fr)_2.2fr]'
      ]}
    >
      <div
        class={[
          'flex flex-col gap-8 p-(--pad)',
          !small && 'self-start xl:sticky xl:top-0'
        ]}
      >
        {href ? (
          <External
            href={href}
            class="hover:text-primary flex items-start justify-between gap-6 transition-colors duration-150"
          >
            {logo}
            <Arrow small />
          </External>
        ) : (
          logo
        )}
        <div class="flex max-w-[62ch] flex-col gap-5">
          <p class="quiet trim text-sm">
            <Numbers>{when}</Numbers>
          </p>
          <p class="trim leading-relaxed text-pretty xl:text-sm/relaxed 2xl:text-base/relaxed">
            <Numbers>{detail}</Numbers>
          </p>
        </div>
      </div>
      <div class={['border-t', !small && 'xl:border-t-0 xl:border-l']}>
        {Results ? <Results /> : shot && <Shot shot={SHOTS[shot]} />}
      </div>
    </article>
  )
}

export const Work = () => (
  <Section id="work" title="Work">
    <div class="grid gap-(--pad) md:grid-cols-2">
      <Company job={JOB} />
      <h3 class="display trim mt-10 text-3xl md:col-span-2 md:mt-16 md:text-4xl">
        <Ink>Before that</Ink>
      </h3>
      {PREVIOUS_JOBS.map((job) => (
        <Company job={job} />
      ))}
      <div class="border bg-black/85 md:col-span-2">
        <School />
      </div>
    </div>
  </Section>
)
