import { SHOTS } from '@/content/shots'
import { SCHOOL } from '@/content/site'

import { CompanyLogo } from './company-logo'
import { Numbers } from './numbers'
import { External } from './panel'
import { Shot } from './shot'

/** The degree, with the graduation slide folded away behind the letters. */
export function School() {
  const [before, letters, after] = SCHOOL.detail
  return (
    <>
      <div class="grid items-start gap-x-12 gap-y-8 p-(--pad) wide:grid-cols-[1.15fr_1fr]">
        <External
          href={SCHOOL.href}
          class="group w-fit max-w-full transition-colors duration-150 hover:text-primary"
        >
          <CompanyLogo
            name={SCHOOL.name}
            class="text-[clamp(2.75rem,2rem+1.5vw,3.75rem)]"
          />
        </External>
        <div class="flex max-w-[62ch] flex-col gap-5">
          <p class="label text-sm trim">
            <Numbers>{SCHOOL.when}</Numbers>
          </p>
          <p class="leading-relaxed text-pretty trim">
            {before}
            <button
              type="button"
              aria-controls="slide"
              aria-expanded="false"
              title="See my graduation slide"
              class="inline inline-link aria-expanded:text-primary"
            >
              {letters}
            </button>
            {after}
          </p>
        </div>
      </div>
      <div id="slide" hidden class="overflow-clip">
        <div>
          <Shot shot={SHOTS.graduation} />
        </div>
      </div>
    </>
  )
}
