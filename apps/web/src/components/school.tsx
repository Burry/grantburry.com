import { PlusIcon } from '@phosphor-icons/react'
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger
} from '@ui-sdk/react/collapsible'

import { SHOTS } from '@/content/shots'
import { SCHOOL } from '@/content/site'

import { CompanyLogo } from './company-logo'
import { Arrow, External, PANEL, QUIET } from './parts'
import { Shot } from './shot'

/** The degree, with the graduation slide folded away until someone asks. */
export function School() {
  return (
    <>
      <External
        href={SCHOOL.href}
        className={`${PANEL} grid items-end gap-x-12 gap-y-16 px-6 pt-10 pb-8 md:px-10 xl:grid-cols-[1.15fr_1fr]`}
      >
        <CompanyLogo
          name={SCHOOL.name}
          className="text-[clamp(2.75rem,2rem+1.5vw,3.75rem)]"
        />
        <span className="flex items-end justify-between gap-6">
          <span className="max-w-[54ch] leading-relaxed text-pretty">
            <span className={`${QUIET} mb-2 block text-sm`}>{SCHOOL.when}</span>
            {SCHOOL.detail}
          </span>
          <Arrow />
        </span>
      </External>
      <Collapsible className="border-t">
        <CollapsibleTrigger
          className={`${PANEL} flex w-full items-center justify-between gap-6 px-6 py-5 text-left md:px-10`}
        >
          <span className="display text-xl">Graduation slide</span>
          <PlusIcon
            aria-hidden="true"
            className={`${QUIET} unfold-icon size-6 shrink-0 md:size-8`}
          />
        </CollapsibleTrigger>
        <CollapsiblePanel className="unfold">
          <Shot shot={SHOTS.graduation} />
        </CollapsiblePanel>
      </Collapsible>
    </>
  )
}
