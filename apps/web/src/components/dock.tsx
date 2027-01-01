import { PauseIcon, PlayIcon, SunIcon } from '@phosphor-icons/react'
import { Toggle } from '@ui-sdk/react/toggle'

import { setSetting, useSettings } from '@/lib/settings'
import { Terminal } from '@/shell/terminal'

const PAGES = [
  ['#work', 'Work'],
  ['#agents', 'Agents'],
  ['#projects', 'Projects'],
  ['#links', 'Links']
] as const

const toggle =
  'grid size-14 place-items-center border-l text-muted-foreground hover:bg-white hover:text-black data-pressed:text-white data-pressed:hover:text-black [&_svg]:size-5'

/** The bar along the bottom: terminal, navigation and display settings. */
export function Dock({ home = '' }: { home?: string }) {
  const { motion, hdr } = useSettings()
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 flex border-t bg-black pb-[env(safe-area-inset-bottom)] pl-5 md:pl-10 print:hidden">
      <Terminal />
      <nav aria-label="Main" className="hidden md:block">
        <ul className="flex h-14">
          {PAGES.map(([href, label]) => (
            <li key={href} className="border-l">
              <a
                href={home + href}
                className="text-muted-foreground grid h-full place-items-center px-5 text-sm hover:bg-white hover:text-black"
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <Toggle
        aria-label="HDR"
        title="HDR"
        pressed={hdr}
        onPressedChange={(value) => setSetting('hdr', value)}
        className={`${toggle} [@media(dynamic-range:standard)]:hidden`}
      >
        <SunIcon weight={hdr ? 'fill' : 'regular'} />
      </Toggle>
      <Toggle
        aria-label="Motion"
        title="Motion"
        pressed={motion}
        onPressedChange={(value) => setSetting('motion', value)}
        className={toggle}
      >
        {motion ? <PauseIcon weight="fill" /> : <PlayIcon weight="fill" />}
      </Toggle>
    </div>
  )
}
