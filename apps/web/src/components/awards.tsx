import { AWARDS } from '@/content/site'

import { Ink } from './lit'
import { Numbers } from './numbers'
import { Section } from './section'
import { Trophy } from './trophy'

export const Awards = () => (
  <Section id="awards" title="Awards">
    <ul
      data-trophies
      class="grid auto-rows-auto grid-cols-2 gap-px border bg-white/20 md:grid-cols-3"
    >
      {AWARDS.map(({ name, detail, trophy }) => (
        <li class="group/award row-span-2 grid grid-rows-subgrid gap-0 bg-black px-3 py-(--pad) text-center">
          <div class="grid items-end justify-items-center pb-(--pad)">
            <Trophy name={trophy} />
          </div>
          <h3 class="relative flex flex-col gap-4">
            <span class="display trim block text-xl md:text-2xl">
              <Ink>
                <Numbers>{name}</Numbers>
              </Ink>
            </span>{' '}
            <span class="text-muted-foreground trim block text-sm text-balance">
              {detail}
            </span>
          </h3>
        </li>
      ))}
    </ul>
  </Section>
)
