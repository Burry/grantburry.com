import { Fragment, useId } from 'react'

import type { TrophyName } from '@/content/site'
import { type Solid, TROPHIES } from '@/content/trophies'

import { Lit } from './lit'

/** How far the sides go back, as a part of the way to the vanishing point. */
const DEPTH = 0.12

interface TrophyProps {
  name: TrophyName
  /** How many places it stands from the middle of the row, to the left. */
  turn: number
}

/** The sides of a shape that face the viewer, with the light they catch. */
function sidesOf({ points, red }: Solid, [x, y]: readonly [number, number]) {
  const back = points.map(
    ([px, py]) => [px + (x - px) * DEPTH, py + (y - py) * DEPTH] as const
  )
  return points.flatMap((from, index) => {
    const next = (index + 1) % points.length
    const to = points[next]
    const [start, end] = [back[index], back[next]]
    if (!to || !start || !end) return []
    // Every shape goes round clockwise, so what is outside is to the left.
    const facing =
      (to[0] - from[0]) * (y - from[1]) - (to[1] - from[1]) * (x - from[0])
    if (facing >= 0) return []
    return {
      red,
      quad: [from, to, end, start],
      from: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2],
      to: [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2]
    }
  })
}

const lowest = ({ points }: Solid) => Math.max(...points.map(([, y]) => y))
const number = (value = 0) => Number(value.toFixed(1))
const list = (points: readonly (readonly number[])[]) =>
  points.map((point) => point.map(number).join()).join(' ')

/** An award of solid light, standing in the same corridor as the rest. */
export function Trophy({ name, turn }: TrophyProps) {
  const id = useId()
  const { label, solids, mark } = TROPHIES[name]
  const eye = [100 + turn * 80, -130] as const
  // From below to above, so what stands on top hides what is behind it.
  const sides = solids
    .toSorted((a, b) => lowest(b) - lowest(a))
    .flatMap((solid) => sidesOf(solid, eye))
  const scale = mark ? mark.size / mark.width : 1
  const fronts = (red: boolean) =>
    solids
      .filter((solid) => Boolean(solid.red) === red)
      .map(({ points }) => <polygon key={list(points)} points={list(points)} />)

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox="0 -6 200 194"
      className="w-full max-w-32 overflow-visible md:max-w-40"
    >
      <defs>
        {sides.map(({ from, to, red }, index) => (
          <linearGradient
            key={list([from, to])}
            id={`${id}${index}`}
            gradientUnits="userSpaceOnUse"
            x1={number(from[0])}
            y1={number(from[1])}
            x2={number(to[0])}
            y2={number(to[1])}
          >
            <stop stopColor={red ? '#f00' : '#fff'} stopOpacity={0.7} />
            <stop
              offset={1}
              stopColor={red ? '#f00' : '#fff'}
              stopOpacity={0.06}
            />
          </linearGradient>
        ))}
      </defs>
      <g className="opacity-55 transition-opacity duration-300 group-hover/award:opacity-100 group-hover/award:duration-100">
        {sides.map(({ quad }, index) => (
          <Fragment key={list(quad)}>
            <polygon points={list(quad)} fill="#000" />
            <polygon points={list(quad)} fill={`url(#${id}${index})`} />
          </Fragment>
        ))}
      </g>
      <g className="fill-white">
        <Lit width={200} height={200}>
          {fronts(false)}
        </Lit>
      </g>
      <g className="fill-primary">
        <Lit width={200} height={200} red>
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
  )
}
