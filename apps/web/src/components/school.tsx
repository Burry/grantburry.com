import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger
} from '@ui-sdk/react/collapsible'

import { SHOTS } from '@/content/shots'
import { SCHOOL } from '@/content/site'

import { CompanyLogo } from './company-logo'
import { External, INLINE_LINK, QUIET } from './parts'
import { Shot } from './shot'

/** The degree, with the graduation slide folded away behind the letters. */
export function School() {
  const [before, letters, after] = SCHOOL.detail
  return (
    <Collapsible>
      <div className="grid items-end gap-x-12 gap-y-16 px-6 pt-10 pb-8 md:px-10 xl:grid-cols-[1.15fr_1fr]">
        <External
          href={SCHOOL.href}
          className="group hover:text-primary w-fit max-w-full transition-colors duration-150"
        >
          <CompanyLogo
            name={SCHOOL.name}
            className="text-[clamp(2.75rem,2rem+1.5vw,3.75rem)]"
          />
        </External>
        <div className="max-w-[54ch] leading-relaxed text-pretty">
          <p className={`${QUIET} mb-2 text-sm`}>{SCHOOL.when}</p>
          <p>
            {before}
            <CollapsibleTrigger
              title="See my graduation slide"
              className={`${INLINE_LINK} aria-expanded:text-primary inline cursor-pointer`}
            >
              {letters}
            </CollapsibleTrigger>
            {after}
          </p>
        </div>
      </div>
      <CollapsiblePanel className="unfold">
        <Shot shot={SHOTS.graduation} />
      </CollapsiblePanel>
    </Collapsible>
  )
}
