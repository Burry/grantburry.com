import { useRef } from 'react'

import { AWARDS } from '@/content/site'
import { usePerspective } from '@/lib/perspective'

import { Ink } from './lit'
import { Numbers } from './numbers'
import { Section } from './parts'
import { Trophy } from './trophy'

export function Awards() {
  const ref = useRef<HTMLUListElement>(null)
  usePerspective(ref, '.trophy')
  return (
    <Section id="awards" title="Awards">
      <ul
        ref={ref}
        className="grid auto-rows-auto grid-cols-2 gap-px border bg-white/20 md:grid-cols-3"
      >
        {AWARDS.map(({ name, detail, trophy }) => (
          <li
            key={name}
            className="group/award row-span-2 grid grid-rows-subgrid gap-0 bg-black px-3 py-(--pad) text-center"
          >
            <div className="grid items-end justify-items-center pb-(--pad)">
              <Trophy name={trophy} />
            </div>
            <h3 className="relative flex flex-col gap-4">
              <span className="display trim block text-xl md:text-2xl">
                <Ink>
                  <Numbers>{name}</Numbers>
                </Ink>
              </span>{' '}
              <span className="text-muted-foreground trim block text-sm text-balance">
                {detail}
              </span>
            </h3>
          </li>
        ))}
      </ul>
    </Section>
  )
}
