import {
  PauseIcon,
  PlayIcon,
  SunIcon,
  TerminalWindowIcon
} from '@phosphor-icons/react'
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger
} from '@ui-sdk/react/collapsible'
import { Toggle } from '@ui-sdk/react/toggle'
import { useEffect, useRef } from 'react'
import { flushSync } from 'react-dom'

import { setSetting, useSettings } from '@/lib/settings'
import { Terminal } from '@/shell/terminal'

const PAGES = [
  ['#work', 'Work'],
  ['#stack', 'Stack'],
  ['#projects', 'Projects'],
  ['#links', 'Links']
] as const

const button =
  'grid size-14 shrink-0 place-items-center text-muted-foreground hover:bg-white hover:text-black [&_svg]:size-5'
const toggle = `${button} border-l data-pressed:text-white data-pressed:hover:text-black`

/** The bar along the bottom: terminal, navigation and display settings. */
export function Dock({ home = '' }: { home?: string }) {
  const { motion, hdr, prompt } = useSettings()
  const trigger = useRef<HTMLButtonElement>(null)
  const field = useRef<HTMLInputElement>(null)

  function unfold() {
    // The field has to be on screen before it can take the focus.
    flushSync(() => setSetting('prompt', true))
    field.current?.focus()
  }

  function fold() {
    setSetting('prompt', false)
    trigger.current?.focus()
  }

  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (event.key !== 'k' || !(event.metaKey || event.ctrlKey)) return
      event.preventDefault()
      unfold()
    }
    addEventListener('keydown', shortcut)
    return () => removeEventListener('keydown', shortcut)
  }, [])

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-end print:hidden">
      <Collapsible
        open={prompt}
        onOpenChange={(open) => (open ? unfold() : fold())}
        className="dock pointer-events-auto relative -ml-px flex border-t border-l pb-[env(safe-area-inset-bottom)]"
      >
        <span
          aria-hidden="true"
          className="frosted pointer-events-none absolute inset-0 -z-10"
        />
        <CollapsibleTrigger
          ref={trigger}
          aria-label="Command prompt"
          aria-keyshortcuts="Meta+K Control+K"
          title={prompt ? 'Hide the command prompt' : 'Command prompt (⌘K)'}
          className={`${button} aria-expanded:text-white aria-expanded:hover:text-black`}
        >
          <TerminalWindowIcon weight={prompt ? 'fill' : 'regular'} />
        </CollapsibleTrigger>
        <CollapsiblePanel keepMounted className="dock-prompt border-l">
          <Terminal field={field} onExit={fold} />
        </CollapsiblePanel>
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
          className={`${toggle} hidden [@media(dynamic-range:high)]:grid`}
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
      </Collapsible>
    </div>
  )
}
