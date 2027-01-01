import { type Atlas, ATLASES, type Place, ROUTES } from '@/content/places'

import type { Pose } from './camera'

interface View extends Pose {
  spins?: boolean
  /** How bright the flights are. */
  routes: number
  snows?: boolean
  tower: (place: Place) => { height: number; pointed: number }
}

const flightsTo = ({ airports = [] }: Place) =>
  ROUTES.filter(({ ends }) => ends.some((end) => airports.includes(end)))
    .map(({ flights }) => flights)
    .reduce((sum, flights) => sum + flights, 0)

export const VIEWS: Record<Atlas['id'], View> = {
  lived: {
    lat: 41,
    lon: -98,
    rise: 1,
    tilt: 24,
    reach: 0.42,
    routes: 0,
    tower: () => ({ height: 0.16, pointed: 0 })
  },
  traveled: {
    lat: 32,
    lon: -96,
    rise: 0,
    tilt: 0,
    reach: 1.12,
    spins: true,
    routes: 1,
    tower: (place) => ({
      height: 0.02 + 0.008 * Math.sqrt(flightsTo(place)),
      pointed: 0
    })
  },
  skied: {
    lat: 43.5,
    lon: -113.5,
    rise: 1,
    tilt: 30,
    reach: 0.17,
    routes: 0,
    snows: true,
    tower: () => ({ height: 0.2, pointed: 1 })
  }
}

/** What a place looks like from up close. */
const CLOSE = { rise: 1, tilt: 34, reach: 0.15 }

/** Every place on every map, in the order of the names in the page. */
export const PINS = ATLASES.flatMap(({ id, places }) =>
  places.map((place) => ({
    atlas: id,
    name: place.name,
    weight: flightsTo(place),
    ...VIEWS[id].tower(place)
  }))
)

/** Where to look from, for one place or for all of them. */
export function poseFor(id: Atlas['id'], name?: string): Pose {
  const place = ATLASES.find((atlas) => atlas.id === id)?.places.find(
    (one) => one.name === name
  )
  if (!place) return VIEWS[id]
  const [lat, lon] = place.at
  return { ...CLOSE, lat, lon }
}
