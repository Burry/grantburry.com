import { AWARDS } from '@/content/site'

import { Ink } from './lit'
import { Numbers } from './numbers'
import { Section } from './parts'
import { Trophy } from './trophy'

/** The trophies recede to one point, above the one in the middle. */
const middle = (AWARDS.length - 1) / 2

export function Awards() {
  return (
    <Section id="awards" title="Awards">
      <ul className="grid auto-rows-auto grid-cols-2 gap-px border bg-white/20 md:grid-cols-6 xl:grid-cols-5">
        {AWARDS.map(({ name, detail, trophy }, index) => (
          <li
            key={name}
            className="group/award row-span-2 grid grid-rows-subgrid gap-0 bg-black last:col-span-2 md:col-span-2 md:nth-[n+4]:col-span-3 xl:col-span-1!"
          >
            <div className="grid place-items-end justify-items-center px-4 pt-10 pb-5 md:pt-14 md:pb-7">
              <Trophy name={trophy} turn={middle - index} />
            </div>
            <h3 className="px-5 pb-7 md:px-6 md:pb-9">
              <span className="display block text-xl md:text-2xl">
                <Ink>
                  <Numbers>{name}</Numbers>
                </Ink>
              </span>{' '}
              <span className="text-muted-foreground mt-2 block text-sm">
                {detail}
              </span>
            </h3>
          </li>
        ))}
      </ul>
    </Section>
  )
}
