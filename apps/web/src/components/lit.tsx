import type { Child } from '@workspace/html'
import red from '@workspace/ui/assets/hdr-red.png'
import white from '@workspace/ui/assets/hdr-white.png'

/** Text that is brighter than white, on displays that can show it. */
export const Ink = ({ children }: { children: Child }) => (
  <span class="hdr-ink">{children}</span>
)

interface LitProps {
  /** Unique on the page. */
  id: string
  /** The same as the SVG has, because not every one starts at 0. */
  viewBox: string
  /** For shapes in the accent colour. */
  red?: boolean
  children: Child
}

/**
 * The same for the shapes of an SVG. They are drawn once in the current colour,
 * and once as a mask over a bright swatch, which takes over where it can.
 */
export function Lit({ id, viewBox, red: accent, children }: LitProps) {
  const [x = 0, y = 0, width = 0, height = 0] = viewBox.split(' ').map(Number)
  return (
    <>
      <g class="hdr-unlit">
        <g id={`${id}-shape`}>{children}</g>
      </g>
      <mask id={`${id}-mask`} style={{ 'mask-type': 'alpha' }}>
        <use href={`#${id}-shape`} />
      </mask>
      <image
        href={accent ? red : white}
        x={x - width * 0.05}
        y={y - height * 0.05}
        width={width * 1.1}
        height={height * 1.1}
        preserveAspectRatio="none"
        mask={`url(#${id}-mask)`}
        class="hdr-lit"
      />
    </>
  )
}
