import { ARTISTS, QUIP, SETS } from '@/content/music'
import { SHOTS } from '@/content/shots'

import { Arrow } from './icon'
import { Ink } from './lit'
import { Numbers } from './numbers'
import { External, Panel } from './panel'
import { Section } from './section'
import { Shot } from './shot'

export const Music = () => (
  <Section id="music" title="Music">
    <div class="grid gap-px border bg-white/20 md:grid-cols-2">
      {SETS.map(({ name, href, detail, shot }) => (
        <div class="bg-black">
          <Panel href={href} class="block">
            <Shot shot={SHOTS[shot]} />
            <span class="flex items-start justify-between gap-6 p-(--pad)">
              <span class="flex flex-col gap-5">
                <span class="display trim block text-xl md:text-2xl">
                  <Ink>{name}</Ink>
                </span>
                <span class="quiet trim block text-sm/relaxed">
                  <Numbers>{detail}</Numbers>
                </span>
              </span>
              <Arrow small />
            </span>
          </Panel>
        </div>
      ))}
      <div class="grid gap-x-12 gap-y-8 bg-black p-(--pad) md:col-span-2 xl:grid-cols-[minmax(19rem,1fr)_2.2fr]">
        <p class="trim max-w-[62ch] leading-relaxed text-pretty xl:text-sm/relaxed 2xl:text-base/relaxed">
          {QUIP}
        </p>
        <ul aria-label="Artists" class="names">
          {ARTISTS.map(({ name, href }) => (
            <li>
              <External href={href}>{name}</External>
            </li>
          ))}
        </ul>
      </div>
    </div>
  </Section>
)
