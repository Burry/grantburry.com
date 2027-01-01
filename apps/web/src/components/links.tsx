import { LINK_MARKS } from '@/content/link-marks'
import { type LinkId, LINKS } from '@/content/site'

import { Ink, Lit } from './lit'
import { External, PANEL, QUIET, Section } from './parts'

const RED = 'not-hover:hdr-red bg-primary text-black hover:bg-white'

function Mark({ id }: { id: LinkId }) {
  const { viewBox, size, paths } = LINK_MARKS[id]
  const [, , width = 0, height = 0] = viewBox.split(' ').map(Number)
  const shapes = paths.map((path) => <path key={path} d={path} />)
  return (
    <svg
      aria-hidden="true"
      viewBox={viewBox}
      fillRule="evenodd"
      className="w-auto fill-current"
      style={{ height: `${size}em` }}
    >
      {id === 'email' ? (
        shapes
      ) : (
        <Lit width={width} height={height}>
          {shapes}
        </Lit>
      )}
    </svg>
  )
}

/** Lets a long address break after a slash, and nowhere else. */
function Handle({ children }: { children: string }) {
  const [first, ...rest] = children.split('/')
  return (
    <>
      {first}
      {rest.map((part) => (
        <span key={part}>
          /<wbr />
          {part}
        </span>
      ))}
    </>
  )
}

/** Email takes a row of its own, or four places next to six equal cards. */
export function Links() {
  return (
    <Section id="links" title="Links">
      <ul className="grid grid-cols-2 gap-px border bg-white/20 md:grid-cols-3 xl:grid-cols-5">
        {LINKS.map(({ id, name, handle, href }) => {
          const email = id === 'email'
          return (
            <li
              key={id}
              className={`bg-black ${email ? 'col-span-full xl:col-span-2 xl:row-span-2' : ''}`}
            >
              <External
                href={href}
                className={`flex h-full flex-col justify-between gap-12 p-(--pad) md:gap-20 ${email ? RED : PANEL}`}
              >
                <span
                  className={`flex h-[1.1em] items-start ${email ? 'text-6xl md:text-8xl' : 'text-4xl'}`}
                >
                  <Mark id={id} />
                </span>
                <span className="flex flex-col gap-4">
                  <span
                    className={`display trim block ${email ? '-ml-[0.06em] text-[clamp(3rem,1.5rem+6vw,7rem)]' : 'text-2xl md:text-3xl'}`}
                  >
                    {email ? name : <Ink>{name}</Ink>}
                  </span>
                  <span
                    className={`trim block text-xs tracking-tight sm:text-sm sm:tracking-normal ${email ? '' : QUIET}`}
                  >
                    <Handle>{handle}</Handle>
                  </span>
                </span>
              </External>
            </li>
          )
        })}
      </ul>
    </Section>
  )
}
