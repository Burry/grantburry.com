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
      <span className="flex items-center justify-between gap-6 px-6 py-4 text-sm md:px-10">
        {new URL(RFI).host}
        <Arrow />
      </span>
      <Demo shot={SHOTS.evolve} />
    </External>
  )
}

function Article() {
  return (
    <External href={ARTICLE.href} className={`${PANEL} block border-t`}>
      <span className="grid gap-x-12 gap-y-10 px-6 py-8 md:px-10 md:py-10 xl:grid-cols-[1.15fr_1fr]">
        <span className="flex flex-col gap-4">
          <span className="display flex items-start justify-between gap-6 text-[clamp(1.75rem,1.2rem+1.6vw,2.75rem)]">
            <Ink>
              <Numbers>{ARTICLE.title}</Numbers>
            </Ink>
            <span className="xl:hidden">
              <Arrow />
            </span>
          </span>
          <span className={`${QUIET} max-w-[62ch] leading-relaxed text-pretty`}>
            <Numbers>{ARTICLE.detail}</Numbers>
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
                  <Ink>
                    <Numbers>{value}</Numbers>
                  </Ink>
                </span>
                <span className={`${QUIET} text-sm`}>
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
      <span className="flex items-center justify-between gap-6 px-6 py-6 md:px-10">
        <span>
          <span className="display block text-xl">
            <Ink>{RECOVERY.name}</Ink>
          </span>
          <span className={`${QUIET} mt-1 block text-sm`}>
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
  const layout = `grid gap-x-12 gap-y-10 px-6 py-8 md:p-10 ${wide ? 'items-start xl:grid-cols-[1.15fr_1fr]' : 'h-full content-between'}`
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
        <span className="max-w-[62ch] leading-relaxed text-pretty">
          <span className={`${QUIET} mb-2 block text-sm`}>
            <Numbers>{job.when}</Numbers>
          </span>
          <Numbers>{job.detail}</Numbers>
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

      <h3 className="display mt-20 mb-6 text-3xl md:text-4xl">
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
