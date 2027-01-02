import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import atlas from 'world-atlas/land-50m.json'

import { ATLASES } from '@/content/places'
import type { Spot } from '@/content/routes'
import { createCells } from '@/globe/cells'
import { RADIANS, towards, type Vector } from '@/globe/vector'

// Works out which cells of the globe are land, and writes one bit for each to
// `src/globe/land.ts`. Run it after changing the cells or adding a place.
const topology = atlas as unknown as Topology<{ land: GeometryCollection }>
const polygons = feature(topology, topology.objects.land)
  .features.flatMap(({ geometry }) => {
    if (geometry.type === 'Polygon') return [geometry.coordinates]
    return geometry.type === 'MultiPolygon' ? geometry.coordinates : []
  })
  .map((rings) => {
    const lons = (rings[0] ?? []).map(([lon = 0]) => lon)
    const lats = (rings[0] ?? []).map(([, lat = 0]) => lat)
    return {
      rings,
      west: Math.min(...lons),
      east: Math.max(...lons),
      south: Math.min(...lats),
      north: Math.max(...lats)
    }
  })

const spot = ([x, y, z]: Vector): Spot => [
  Math.asin(y) / RADIANS,
  Math.atan2(x, z) / RADIANS
]

// Three cells share every corner.
const known = new Map<Vector, boolean>()
function dry(at: Vector) {
  const answer = known.get(at) ?? isDry(at)
  known.set(at, answer)
  return answer
}

function isDry(at: Vector) {
  const [lat, lon] = spot(at)
  return polygons.some(({ rings, west, east, south, north }) => {
    if (lon < west || lon > east || lat < south || lat > north) return false
    let inside = false
    for (const ring of rings) {
      for (const [index, [x = 0, y = 0]] of ring.entries()) {
        const [u = 0, v = 0] = ring.at(index - 1) ?? []
        if (y > lat !== v > lat && lon < ((u - x) * (lat - y)) / (v - y) + x)
          inside = !inside
      }
    }
    return inside
  })
}

const cells = createCells()
const sides = cells.sides(() => true)
const land = new Uint8Array(Math.ceil(cells.count / 8))
const mark = (cell: number) => {
  land[cell >> 3] = (land[cell >> 3] ?? 0) | (1 << (cell & 7))
}
for (let cell = 0; cell < cells.count; cell++) {
  const points = [
    cells.centerOf(cell),
    ...(sides.get(cell) ?? []).map(({ from }) => from)
  ]
  if (points.filter(dry).length * 2 > points.length) mark(cell)
}
// Small islands are less than half a cell, but a place still needs ground.
for (const { places } of ATLASES)
  for (const { at } of places) mark(cells.nearest(towards(at)))

await Bun.write(
  new URL('../src/globe/land.ts', import.meta.url),
  `/** One bit for each cell, which is 1 on land. Written by \`scripts/land.ts\`. */
export const LAND =
  '${land.toBase64()}'
`
)
