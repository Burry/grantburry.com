import type { Child } from '@workspace/html'

import type { IconName } from '@/content/icons'
import { INTRO, LINKS, RESUME, SITE } from '@/content/site'

import { Icon } from './icon'
import { Ink } from './lit'
import { External } from './panel'
import { Wordmark } from './wordmark'

export const Headline = ({ class: className }: { class: string }) => (
  <p class={['display relative z-10 max-w-[17ch]', className]}>
    <Ink>{SITE.description}</Ink>
  </p>
)

const SIDES = ['top', 'bottom', 'left', 'right']

interface SlabProps {
  href: string
  icon: IconName
  class: string
  children: Child
}

/** A button of solid light, with sides that recede into the scene. */
const Slab = ({ href, icon, class: className, children }: SlabProps) => (
  <External href={href} class="slab">
    <span
      class={[
        'slab-face font-heading flex h-full items-center justify-between gap-6 px-6 text-2xl font-semibold tracking-tight text-black',
        className
      ]}
    >
      {children}
      <Icon name={icon} class="size-7" />
    </span>
    {SIDES.map((side) => (
      <span aria-hidden="true" data-side={side} />
    ))}
  </External>
)

export const Hero = () => (
  <header id="top" class="opening pb-14">
    <h1>
      <span class="sr-only">{SITE.name}</span>
      <Wordmark />
    </h1>
    <div class="pt-16 md:pt-[clamp(2.5rem,13svh-3.5rem,6rem)] lg:pl-56">
      <Headline class="text-[clamp(1.75rem,min(10vw,1.35rem+5.3vw,10svh),6.5rem)]" />
      <div class="mt-8 grid items-end gap-x-12 gap-y-16 md:mt-[clamp(2rem,9svh-2.75rem,3.5rem)] xl:grid-cols-[1fr_auto]">
        <p class="scrim max-w-[54ch] text-[0.9375rem]/relaxed text-pretty text-white md:text-lg/relaxed">
          {INTRO}
        </p>
        <div
          data-slabs
          class="grid gap-x-6 gap-y-12 sm:grid-cols-2 xl:w-[37rem]"
        >
          <Slab href={LINKS[0].href} icon="envelope" class="hdr-red bg-primary">
            Prompt me
          </Slab>
          <Slab href={RESUME} icon="out" class="hdr-white bg-white">
            Read my résumé
          </Slab>
        </div>
      </div>
    </div>
  </header>
)
