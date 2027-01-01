import { PROCESS, TOOLS } from '@/content/site'

import { Section } from './parts'

/** How the work gets done, and who does it. */
export function Agents() {
  return (
    <Section id="agents" title="Agents">
      <ul className="grid gap-px border bg-white/20 lg:grid-cols-3">
        {PROCESS.map((step) => (
          <li
            key={step.name}
            className="flex flex-col gap-10 bg-black px-6 pt-12 pb-8 first:pt-20 md:px-8 lg:gap-24 lg:pt-28 lg:first:pt-28"
          >
            <h3 className="display text-[clamp(3rem,2rem+2.5vw,5rem)]">
              {step.name}
            </h3>
            <p className="max-w-[54ch] leading-relaxed text-pretty">
              {step.detail}
            </p>
          </li>
        ))}
      </ul>
      <ul
        aria-label="Tools"
        className="flex flex-wrap gap-px border border-t-0 bg-white/20"
      >
        {TOOLS.map((tool) => (
          <li
            key={tool}
            className="text-muted-foreground grow bg-black px-5 py-4 text-center text-sm whitespace-nowrap"
          >
            {tool}
          </li>
        ))}
      </ul>
    </Section>
  )
}
