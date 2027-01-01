import { type Logo, type LogoName, LOGOS } from '@/content/logos'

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

export function CompanyLogo({
  name,
  className
}: {
  name: LogoName
  className?: string
}) {
  const { width, height, paths, seam }: Logo = LOGOS[name]
  const em = HEIGHT[name]
  const viewBox = `0 0 ${width} ${height}`
  return (
    <span className={`block ${className ?? ''}`}>
      <svg
        role="img"
        aria-label={name}
        viewBox={viewBox}
        className="h-auto max-w-full overflow-visible fill-current"
        style={{ width: `${(em * width) / height}em` }}
        {...(seam && { stroke: 'currentColor', strokeWidth: seam })}
      >
        <title>{name}</title>
        <Lit viewBox={viewBox}>
          {paths.map((path) => (
            <path key={path} d={path} />
          ))}
        </Lit>
      </svg>
    </span>
  )
}
