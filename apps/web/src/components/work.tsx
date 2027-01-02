import { SHOTS } from '@/content/shots'
import { JOB, type Job, PREVIOUS_JOBS, type Result } from '@/content/site'

import { CompanyLogo } from './company-logo'
import { Arrow } from './icon'
import { Ink } from './lit'
import { Numbers } from './numbers'
import { External, Panel } from './panel'
import { School } from './school'
import { Section } from './section'
import { Shot } from './shot'

const Figure = ({ value, label }: { value: string; label: string }) => (
  <span class="grid grid-cols-[6.5rem_1fr] items-baseline gap-x-4 gap-y-3 @md:flex @md:flex-col @md:items-start">
    <span class="display text-2xl whitespace-nowrap trim">
      <Ink>
        <Numbers>{value}</Numbers>
      </Ink>
    </span>
    <span class="label text-sm text-pretty trim">{label}</span>
  </span>
)

/**
 * What came out of a job, in words above the screens. Two of them side by side
 * share their rows, so that each part starts on the same line in both. Below
 * that they are plain columns, because nested grids take phones seconds.
 */
const Outcome = ({ result }: { result: Result }) => (
  <Panel
    href={result.href}
    class="flex flex-col split:row-span-4 split:grid split:grid-rows-subgrid"
  >
    <span class="flex items-start justify-between gap-6 p-(--pad)">
      <span class="block display text-xl text-balance trim md:text-2xl">
        <Ink>{result.title}</Ink>
      </span>
      <Arrow small />
    </span>
    <span class="block px-(--pad) pb-(--pad)">
      <span class="block max-w-[62ch] text-sm/relaxed text-pretty prose trim">
        {result.detail}
      </span>
    </span>
    {result.figures && (
      <span class="@container px-(--pad) pb-(--pad)">
        <span class="grid gap-x-6 gap-y-5 @md:grid-cols-3">
          {result.figures.map(([value, label]) => (
            <Figure value={value} label={label} />
          ))}
        </span>
      </span>
    )}
    <Shot shot={SHOTS[result.shot]} />
  </Panel>
)

/** What a job was, with a link on the words that have proof. */
function Detail({ job: { detail, proof } }: { job: Job }) {
  if (!proof) return <Numbers>{detail}</Numbers>
  const [before = '', after = ''] = detail.split(proof.words)
  return (
    <>
      <Numbers>{before}</Numbers>
      <External href={proof.href} class="inline-link">
        {proof.words}
      </External>
      <Numbers>{after}</Numbers>
    </>
  )
}

/** One card for each company, with what came out of it next to who it is. */
function Company({ job }: { job: Job }) {
  const { name, href, when, results, shot, small } = job
  const several = results && results.length > 1
  const logo = (
    <CompanyLogo name={name} class="text-[clamp(2.75rem,2rem+1.5vw,3.5rem)]" />
  )
  return (
    <article
      class={[
        'flex flex-col border bg-black/85',
        small
          ? 'justify-between'
          : 'col-span-full wide:grid wide:grid-cols-[minmax(19rem,1fr)_2.4fr]'
      ]}
    >
      <div class="flex flex-col gap-8 p-(--pad)">
        {href ? (
          <External
            href={href}
            class="flex items-start justify-between gap-6 transition-colors duration-150 hover:text-primary"
          >
            {logo}
            <Arrow small />
          </External>
        ) : (
          logo
        )}
        <div class="flex max-w-[62ch] flex-col gap-5">
          <p class="label text-sm trim">
            <Numbers>{when}</Numbers>
          </p>
          <p class="leading-relaxed text-pretty trim 2xl:text-base/relaxed wide:text-sm/relaxed">
            <Detail job={job} />
          </p>
        </div>
      </div>
      <div
        class={[
          'flex flex-col border-t split:grid',
          !small && 'wide:border-t-0 wide:border-l',
          several &&
            'divide-y split:grid-cols-2 split:divide-x split:divide-y-0'
        ]}
      >
        {results?.map((result) => (
          <Outcome result={result} />
        ))}
        {shot && <Shot shot={SHOTS[shot]} />}
      </div>
    </article>
  )
}

export const Work = () => (
  <Section id="work" title="Work">
    <div class="flex flex-col gap-(--pad) pair:grid pair:grid-cols-2">
      <Company job={JOB} />
      <h3 class="col-span-full mt-10 display text-3xl trim md:text-4xl">
        <Ink>Before that</Ink>
      </h3>
      {PREVIOUS_JOBS.map((job) => (
        <Company job={job} />
      ))}
      <div class="col-span-full border bg-black/85">
        <School />
      </div>
    </div>
  </Section>
)
