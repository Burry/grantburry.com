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
      <div className="grid items-start gap-x-12 gap-y-8 p-(--pad) xl:grid-cols-[1.15fr_1fr]">
        <External
          href={SCHOOL.href}
          className="group hover:text-primary w-fit max-w-full transition-colors duration-150"
        >
          <CompanyLogo
            name={SCHOOL.name}
            className="text-[clamp(2.75rem,2rem+1.5vw,3.75rem)]"
          />
        </External>
        <div className="flex max-w-[62ch] flex-col gap-5">
          <p className={`${QUIET} trim text-sm`}>
            <Numbers>{SCHOOL.when}</Numbers>
          </p>
          <p className="trim leading-relaxed text-pretty">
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
