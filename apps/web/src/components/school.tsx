import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger
} from '@ui-sdk/react/collapsible'

import { SHOTS } from '@/content/shots'
import { SCHOOL } from '@/content/site'

import { CompanyLogo } from './company-logo'
import { Numbers } from './numbers'
import { External, INLINE_LINK, QUIET } from './parts'
import { Shot } from './shot'

/** The degree, with the graduation slide folded away behind the letters. */
export function School() {
  const [before, letters, after] = SCHOOL.detail
  return (
    <Collapsible>
      <div className="grid items-start gap-x-12 gap-y-10 px-6 py-8 md:p-10 xl:grid-cols-[1.15fr_1fr]">
        <External
          href={SCHOOL.href}
          className="group hover:text-primary w-fit max-w-full transition-colors duration-150"
        >
          <CompanyLogo
            name={SCHOOL.name}
            className="text-[clamp(2.75rem,2rem+1.5vw,3.75rem)]"
          />
        </External>
        <div className="max-w-[62ch] leading-relaxed text-pretty">
          <p className={`${QUIET} mb-2 text-sm`}>
            <Numbers>{SCHOOL.when}</Numbers>
          </p>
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
