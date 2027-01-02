import { type Logo, type LogoName, LOGOS } from '@/content/logos'
import { slug } from '@/lib/text'

import { Lit } from './lit'

// Heights in em that make marks of different shapes look the same size.
const HEIGHT: Record<LogoName, number> = {
  Evolve: 1,
  Me4U: 0.72,
  Fireblocks: 0.86,
  BigSpring: 0.86,
  VMware: 0.66,
  Pallet: 1.15,
  'University of Colorado Boulder': 0.72
}

interface Props {
  name: LogoName
  class: string
}

export function CompanyLogo({ name, class: className }: Props) {
  const { width, height, paths, seam }: Logo = LOGOS[name]
  const viewBox = `0 0 ${width} ${height}`
  return (
    <span class={['block', className]}>
      <svg
        role="img"
        aria-label={name}
        viewBox={viewBox}
        class="h-auto max-w-full overflow-visible fill-current"
        style={{ width: `${(HEIGHT[name] * width) / height}em` }}
        stroke={seam === undefined ? undefined : 'currentColor'}
        stroke-width={seam}
      >
        <title>{name}</title>
        <Lit id={`logo-${slug(name)}`} viewBox={viewBox}>
          {paths.map((path) => (
            <path d={path} />
          ))}
        </Lit>
      </svg>
    </span>
  )
}
