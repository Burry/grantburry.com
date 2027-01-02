import type { ClassList } from '@workspace/html'

import { SECTIONS } from '@/content/site'

import { Icon } from './icon'

const BUTTON =
  'text-muted-foreground flex h-14 min-w-14 shrink-0 items-center justify-center gap-3 hover:bg-white hover:text-black [&_svg]:size-5'

const PLACES = [{ id: 'top', name: 'Home' }, ...SECTIONS]

interface LinksProps {
  places: readonly { id: string; name: string }[]
  /** The address of the page that has the sections, unless it is this one. */
  home: string
  item?: ClassList
  link: ClassList
}

const Links = ({ places, home, item, link }: LinksProps) =>
  places.map(({ id, name }) => (
    <li class={item}>
      <a
        href={id === 'top' && home ? home : `${home}#${id}`}
        aria-current={id === 'top' && !home ? 'location' : undefined}
        class={[
          'text-sm text-muted-foreground hover:bg-white hover:text-black aria-[current]:text-foreground',
          link
        ]}
      >
        {name}
      </a>
    </li>
  ))

/** The same navigation for phones, where only the current section fits. */
const Sections = ({ home }: { home: string }) => (
  <>
    <button
      type="button"
      popovertarget="sections"
      class="dock-sections text-foreground"
    >
      <span>
        <span class="sr-only">Section: </span>
        <span data-current>{home ? 'Menu' : 'Home'}</span>
      </span>
      <Icon name="up" />
    </button>
    <nav
      id="sections"
      popover="auto"
      aria-label="Sections"
      class="sections frosted border text-foreground"
    >
      <ul>
        <Links
          places={PLACES}
          home={home}
          item="border-b last:border-b-0"
          link="aria-[current]:before:bg-primary flex h-12 items-center gap-3 px-4 before:size-2"
        />
      </ul>
    </nav>
  </>
)

/** The box in the corner: navigation, settings, and the terminal. */
export const Dock = ({ home = '' }: { home?: string }) => (
  <div class="dock font-mono print:hidden">
    <span aria-hidden="true" class="dock-frame frosted" />
    <div class="dock-content">
      <div class="dock-bar flex">
        <p
          data-folder
          class="dock-title min-w-0 grow items-center truncate text-sm text-muted-foreground"
        />
        <Sections home={home} />
        <button
          type="button"
          aria-label="Terminal"
          aria-controls="terminal"
          aria-expanded="false"
          aria-keyshortcuts="Meta+K Control+K"
          title="Open the terminal (⌘K)"
          class={[BUTTON, 'text-sm md:px-5']}
        >
          <Icon name="terminal" class="in-aria-expanded:hidden" />
          <Icon name="close" class="hidden in-aria-expanded:block" />
          <span class="hidden md:inline">Terminal</span>
        </button>
        <nav aria-label="Main" class="dock-pages">
          <ul class="flex h-14">
            <Links
              places={SECTIONS}
              home={home}
              item="border-l"
              link="grid h-full place-items-center px-5"
            />
          </ul>
        </nav>
        <button
          type="button"
          aria-label="Motion"
          aria-pressed="true"
          title="Motion"
          data-motion-toggle
          class={[
            BUTTON,
            'border-l aria-pressed:text-white aria-pressed:hover:text-black'
          ]}
        >
          <Icon name="play" class="in-aria-pressed:hidden" />
          <Icon name="pause" class="hidden in-aria-pressed:block" />
        </button>
      </div>
      <div id="terminal" class="dock-panel" />
    </div>
  </div>
)
