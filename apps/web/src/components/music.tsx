import { QUIP, SETS } from '@/content/music'
import { SHOTS } from '@/content/shots'

import { Arrow } from './icon'
import { Ink } from './lit'
import { Numbers } from './numbers'
import { Panel } from './panel'
import { Section } from './section'
import { Shot } from './shot'

export const Music = () => (
  <Section id="music" title="Music">
    <div class="grid gap-px border bg-white/20 pair:grid-cols-2">
      <div class="col-span-full bg-black p-(--pad)">
        <p class="leading-relaxed text-pretty trim">{QUIP}</p>
      </div>
      {SETS.map(({ name, href, detail, shot }) => (
        <div class="bg-black">
          <Panel href={href} class="block">
            <Shot shot={SHOTS[shot]} />
            <span class="flex items-start justify-between gap-6 p-(--pad)">
              <span class="flex flex-col gap-5">
                <span class="block display text-xl trim md:text-2xl">
                  <Ink>{name}</Ink>
                </span>
                <span class="block label text-sm/relaxed text-pretty trim">
                  <Numbers>{detail}</Numbers>
                </span>
              </span>
              <Arrow small />
            </span>
          </Panel>
        </div>
      ))}
    </div>
  </Section>
)
