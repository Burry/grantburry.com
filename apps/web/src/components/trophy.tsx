import type { TrophyName } from '@/content/site'
import { type Solid, TROPHIES } from '@/content/trophies'

import { Lit } from './lit'

const VIEW_BOX = '0 -6 200 194'

const round = (value = 0) => Number(value.toFixed(2))

/**
 * The planes behind the edges of a shape. Each starts at the end of its edge
 * and runs back along it, because every shape goes round clockwise and only
 * that leaves the outside of the plane facing out.
 */
const Sides = ({ solid: { points, red } }: { solid: Solid }) =>
  points.map(([toX, toY], index) => {
    const [x, y] = points[(index + 1) % points.length] ?? [0, 0]
    const angle = (Math.atan2(toY - y, toX - x) * 180) / Math.PI
    return (
      <span
        data-red={red}
        style={{
          '--from-x': round(x),
          '--from-y': round(y),
          '--length': round(Math.hypot(toX - x, toY - y)),
          '--angle': `${round(angle)}deg`
        }}
      />
    )
  })

const Front = ({ solid }: { solid: Solid }) => (
  <polygon
    points={solid.points.map((point) => point.map(round).join(',')).join(' ')}
  />
)

export function Trophy({ name }: { name: TrophyName }) {
  const { label, solids, mark } = TROPHIES[name]
  const scale = mark ? mark.size / mark.width : 1

  return (
    <div class="trophy">
      <div
        aria-hidden="true"
        class="opacity-55 transition-opacity duration-300 group-hover/award:opacity-100 group-hover/award:duration-100"
      >
        <div class="trophy-sides">
          {solids.map((solid) => (
            <Sides solid={solid} />
          ))}
        </div>
      </div>
      <svg
        role="img"
        aria-label={label}
        viewBox={VIEW_BOX}
        class="absolute inset-0 overflow-visible"
      >
        {[false, true].map((red) => (
          <g class={red ? 'fill-primary' : 'fill-white'}>
            <Lit
              id={`trophy-${name}-${red ? 'red' : 'white'}`}
              viewBox={VIEW_BOX}
              red={red}
            >
              {solids
                .filter((solid) => Boolean(solid.red) === red)
                .map((solid) => (
                  <Front solid={solid} />
                ))}
            </Lit>
          </g>
        ))}
        {mark && (
          <g
            fill-rule="evenodd"
            transform={`translate(${round(mark.x - mark.size / 2)} ${round(mark.y - (mark.height * scale) / 2)}) scale(${scale.toFixed(4)})`}
          >
            {mark.paths.map((path) => (
              <path d={path} />
            ))}
          </g>
        )}
      </svg>
    </div>
  )
}
