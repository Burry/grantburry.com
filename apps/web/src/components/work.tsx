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
import { Panel } from './panel'
import { School } from './school'
import { Section } from './section'
import { Shot } from './shot'

interface SummaryProps {
  job: Job
  /** Sets the size of the logo. */
  class: string
}

/** The logo and what I did there, side by side unless it has half a row. */
function Summary({ job, class: className }: SummaryProps) {
  const { name, href, when, detail, small } = job
  return (
    <Panel
      href={href}
      class={[
        'grid grow gap-x-12 gap-y-8 p-(--pad)',
        small ? 'content-between' : 'items-start xl:grid-cols-[1.15fr_1fr]'
      ]}
    >
      <span class="flex items-start justify-between gap-6">
        <CompanyLogo name={name} class={className} />
        {href && (
          <span class={small ? '' : 'xl:hidden'}>
            <Arrow />
          </span>
        )}
      </span>
      <span class="flex items-start justify-between gap-6">
        <span class="flex max-w-[62ch] flex-col gap-5">
          <span class="quiet trim block text-sm">
            <Numbers>{when}</Numbers>
          </span>
          <span class="trim block leading-relaxed text-pretty">
            <Numbers>{detail}</Numbers>
          </span>
        </span>
        {href && !small && (
          <span class="hidden xl:block">
            <Arrow />
          </span>
        )}
      </span>
    </Panel>
  )
}

/** The flow itself, under the address where anyone can try it. */
const Flow = () => (
  <Panel href={RFI} class="block border-t">
    <span class="flex items-center justify-between gap-6 px-(--pad) py-5 text-sm md:py-6">
      <span class="trim">{new URL(RFI).host}</span>
      <Arrow />
    </span>
    <Shot shot={SHOTS.evolve} />
  </Panel>
)

const Article = () => (
  <Panel
    href={ARTICLE.href}
    class="grid gap-x-12 gap-y-(--pad) border-t p-(--pad) xl:grid-cols-[1.15fr_1fr]"
  >
    <span class="flex flex-col gap-6 md:gap-7">
      <span class="flex items-start justify-between gap-6">
        <span class="display trim text-[clamp(1.75rem,1.2rem+1.6vw,2.75rem)]">
          <Ink>{ARTICLE.title}</Ink>
        </span>
        <span class="xl:hidden">
          <Arrow />
        </span>
      </span>
      <span class="quiet trim max-w-[62ch] leading-relaxed text-pretty">
        {ARTICLE.detail}
      </span>
    </span>
    <span class="flex items-start justify-between gap-6">
      <span class="flex flex-col gap-8">
        {ARTICLE.results.map(([value, label]) => (
          <span class="grid items-baseline gap-x-6 gap-y-3 sm:grid-cols-[9.5rem_1fr]">
            <span class="display trim text-3xl whitespace-nowrap">
              <Ink>
                <Numbers>{value}</Numbers>
              </Ink>
            </span>
            <span class="quiet trim text-sm">{label}</span>
          </span>
        ))}
      </span>
      <span class="hidden xl:block">
        <Arrow />
      </span>
    </span>
  </Panel>
)

/** The part of the Fireblocks work that anyone can read. */
const Recovery = () => (
  <Panel href={RECOVERY.href} class="block border-t">
    <Shot shot={SHOTS.fireblocks} />
    <span class="flex items-start justify-between gap-6 p-(--pad)">
      <span class="flex flex-col gap-5">
        <span class="display trim block text-xl">
          <Ink>{RECOVERY.name}</Ink>
        </span>
        <span class="quiet trim block text-sm/relaxed text-pretty">
          {RECOVERY.detail}
        </span>
      </span>
      <Arrow />
    </span>
  </Panel>
)

export const Work = () => (
  <Section id="work" title="Work">
    <div class="border">
      <Summary job={JOB} class="text-[clamp(3.5rem,2rem+5vw,6.5rem)]" />
      <Flow />
      <Article />
    </div>

    <h3 class="display trim mt-16 mb-6 text-3xl md:mt-24 md:mb-8 md:text-4xl">
      <Ink>Before that</Ink>
    </h3>
    <ul class="grid gap-px border bg-white/20 md:grid-cols-2">
      {PREVIOUS_JOBS.map((job) => (
        <li class={['flex flex-col bg-black', !job.small && 'md:col-span-2']}>
          <Summary job={job} class="text-[clamp(2.75rem,2rem+1.5vw,3.75rem)]" />
          {job.name === 'Fireblocks' && <Recovery />}
          {job.shot && (
            <div class="border-t">
              <Shot shot={SHOTS[job.shot]} />
            </div>
          )}
        </li>
      ))}
      <li class="bg-black md:col-span-2">
        <School />
      </li>
    </ul>
  </Section>
)
