import type { ReactNode } from 'react'

import type { LogoName } from '@/content/logos'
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
import { Demo } from './demo'
import { Ink } from './lit'
import { Numbers } from './numbers'
import { Arrow, External, PANEL, QUIET, Section } from './parts'
import { School } from './school'
import { Shot } from './shot'

/** The flow itself, under the address where anyone can try it. */
function Flow() {
  return (
    <External href={RFI} className={`${PANEL} block border-t`}>
      <span className="flex items-center justify-between gap-6 px-(--pad) py-5 text-sm md:py-6">
        <span className="trim">{new URL(RFI).host}</span>
        <Arrow />
      </span>
      <Demo shot={SHOTS.evolve} />
    </External>
  )
}

function Article() {
  return (
    <External href={ARTICLE.href} className={`${PANEL} block border-t`}>
      <span className="grid gap-x-12 gap-y-(--pad) p-(--pad) xl:grid-cols-[1.15fr_1fr]">
        <span className="flex flex-col gap-6 md:gap-7">
          <span className="flex items-start justify-between gap-6">
            <span className="display trim text-[clamp(1.75rem,1.2rem+1.6vw,2.75rem)]">
              <Ink>
                <Numbers>{ARTICLE.title}</Numbers>
              </Ink>
            </span>
            <span className="xl:hidden">
              <Arrow />
            </span>
          </span>
          <span
            className={`${QUIET} trim max-w-[62ch] leading-relaxed text-pretty`}
          >
            <Numbers>{ARTICLE.detail}</Numbers>
          </span>
        </span>
        <span className="flex items-start justify-between gap-6">
          <span className="flex flex-col gap-8">
            {ARTICLE.results.map(([value, label]) => (
              <span
                key={value}
                className="grid items-baseline gap-x-6 gap-y-3 sm:grid-cols-[9.5rem_1fr]"
              >
                <span className="display trim text-3xl whitespace-nowrap">
                  <Ink>
                    <Numbers>{value}</Numbers>
                  </Ink>
                </span>
                <span className={`${QUIET} trim text-sm`}>
                  <Numbers>{label}</Numbers>
                </span>
              </span>
            ))}
          </span>
          <span className="hidden xl:block">
            <Arrow />
          </span>
        </span>
      </span>
    </External>
  )
}

/** The part of the Fireblocks work that anyone can read. */
function Recovery() {
  return (
    <External href={RECOVERY.href} className={`${PANEL} block border-t`}>
      <Shot shot={SHOTS.fireblocks} />
      <span className="flex items-start justify-between gap-6 p-(--pad)">
        <span className="flex flex-col gap-5">
          <span className="display trim block text-xl">
            <Ink>{RECOVERY.name}</Ink>
          </span>
          <span className={`${QUIET} trim block text-sm/relaxed text-pretty`}>
            <Numbers>{RECOVERY.detail}</Numbers>
          </span>
        </span>
        <Arrow />
      </span>
    </External>
  )
}

/** What goes below a job. Those without anything share a row. */
const BELOW: Partial<Record<LogoName, ReactNode>> = {
  Evolve: (
    <>
      <Flow />
      <Article />
    </>
  ),
  Me4U: (
    <div className="border-t">
      <Demo shot={SHOTS.me4u} />
    </div>
  ),
  Fireblocks: <Recovery />,
  BigSpring: (
    <div className="border-t">
      <Demo shot={SHOTS.bigspring} />
    </div>
  )
}

interface EntryProps {
  job: Job
  /** Puts the words next to the logo where there is room. */
  wide: boolean
  /** Sets the size of the logo. */
  className: string
}

function Entry({ job, wide, className }: EntryProps) {
  const layout = `grid gap-x-12 gap-y-8 p-(--pad) ${wide ? 'items-start xl:grid-cols-[1.15fr_1fr]' : 'h-full content-between'}`
  const body = (
    <>
      <span className="flex items-start justify-between gap-6">
        <CompanyLogo name={job.name} className={className} />
        {job.href && (
          <span className={wide ? 'xl:hidden' : ''}>
            <Arrow />
          </span>
        )}
      </span>
      <span className="flex items-start justify-between gap-6">
        <span className="flex max-w-[62ch] flex-col gap-5">
          <span className={`${QUIET} trim block text-sm`}>
            <Numbers>{job.when}</Numbers>
          </span>
          <span className="trim block leading-relaxed text-pretty">
            <Numbers>{job.detail}</Numbers>
          </span>
        </span>
        {job.href && wide && (
          <span className="hidden xl:block">
            <Arrow />
          </span>
        )}
      </span>
    </>
  )
  return job.href ? (
    <External href={job.href} className={`${PANEL} ${layout}`}>
      {body}
    </External>
  ) : (
    <div className={`bg-black/85 ${layout}`}>{body}</div>
  )
}

export function Work() {
  return (
    <Section id="work" title="Work">
      <div className="border">
        <Entry
          job={JOB}
          wide
          className="text-[clamp(3.5rem,2rem+5vw,6.5rem)]"
        />
        {BELOW[JOB.name]}
      </div>

      <h3 className="display trim mt-16 mb-6 text-3xl md:mt-24 md:mb-8 md:text-4xl">
        <Ink>Before that</Ink>
      </h3>
      <ul className="grid gap-px border bg-white/20 md:grid-cols-2">
        {PREVIOUS_JOBS.map((job) => {
          const below = BELOW[job.name]
          return (
            <li
              key={job.name}
              className={`bg-black ${below ? 'md:col-span-2' : ''}`}
            >
              <Entry
                job={job}
                wide={Boolean(below)}
                className="text-[clamp(2.75rem,2rem+1.5vw,3.75rem)]"
              />
              {below}
            </li>
          )
        })}
        <li className="bg-black md:col-span-2">
          <School />
        </li>
      </ul>
    </Section>
  )
}
