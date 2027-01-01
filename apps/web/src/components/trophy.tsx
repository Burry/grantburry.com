import type { CSSProperties } from 'react'

import type { TrophyName } from '@/content/site'
import { type Solid, TROPHIES } from '@/content/trophies'

import { Lit } from './lit'

const VIEW_BOX = '0 -6 200 194'

const number = (value = 0) => Number(value.toFixed(2))
const list = (points: readonly (readonly number[])[]) =>
  points.map((point) => point.map(number).join()).join(' ')

/**
 * The planes behind the edges of a shape. Each starts at the end of its edge
 * and runs back along it, because every shape goes round clockwise and only
 * that leaves the outside of the plane facing out.
 */
function sidesOf({ points, red }: Solid) {
  return points.map(([toX, toY], index) => {
    const [x, y] = points[(index + 1) % points.length] ?? [0, 0]
    return {
      red,
      style: {
        '--from-x': number(x),
        '--from-y': number(y),
        '--length': number(Math.hypot(toX - x, toY - y)),
        '--angle': `${number((Math.atan2(toY - y, toX - x) * 180) / Math.PI)}deg`
      } as CSSProperties
    }
  })
}

/** An award of solid light, standing in the same corridor as the rest. */
export function Trophy({ name }: { name: TrophyName }) {
  const { label, solids, mark } = TROPHIES[name]
  const scale = mark ? mark.size / mark.width : 1
  const fronts = (red: boolean) =>
    solids
      .filter((solid) => Boolean(solid.red) === red)
      .map(({ points }) => <polygon key={list(points)} points={list(points)} />)

  return (
    <div className="trophy">
      <div
        aria-hidden="true"
        className="opacity-55 transition-opacity duration-300 group-hover/award:opacity-100 group-hover/award:duration-100"
      >
        <div className="trophy-sides">
          {solids.flatMap(sidesOf).map(({ style, red }) => (
            <span
              key={Object.values(style).join()}
              data-red={red || undefined}
              style={style}
            />
          ))}
        </div>
      </div>
      <svg
        role="img"
        aria-label={label}
        viewBox={VIEW_BOX}
        className="absolute inset-0 overflow-visible"
      >
        <g className="fill-white">
          <Lit viewBox={VIEW_BOX}>{fronts(false)}</Lit>
        </g>
        <g className="fill-primary">
          <Lit viewBox={VIEW_BOX} red>
            {fronts(true)}
          </Lit>
        </g>
        {mark && (
          <g
            fillRule="evenodd"
            transform={`translate(${number(mark.x - mark.size / 2)} ${number(mark.y - (mark.height * scale) / 2)}) scale(${scale.toFixed(4)})`}
          >
            {mark.paths.map((path) => (
              <path key={path} d={path} />
            ))}
          </g>
        )}
      </svg>
    </div>
  )
}
