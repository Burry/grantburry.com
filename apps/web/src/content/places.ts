import { type Airport, FLIGHTS, type Spot } from './routes'

export interface Place {
  name: string
  at: Spot
  /** The airports that lead there. */
  airports?: readonly Airport[]
}

const LIVED: readonly Place[] = [
  { name: 'Bothell', at: [47.76, -122.21] },
  { name: 'Woodinville', at: [47.75, -122.16] },
  { name: 'Bellevue', at: [47.61, -122.2] },
  { name: 'Issaquah', at: [47.53, -122.03] },
  { name: 'Boulder', at: [40.01, -105.27] },
  { name: 'Denver', at: [39.74, -104.99] },
  { name: 'Sunnyvale', at: [37.37, -122.04] },
  { name: 'NYC', at: [40.74, -73.99] }
]

/** Places I stayed in. Airports where I only changed planes are left out. */
const TRAVELED: readonly Place[] = [
  { name: 'Amsterdam', at: [52.37, 4.9], airports: ['AMS'] },
  { name: 'Athens', at: [37.98, 23.73], airports: ['ATH'] },
  { name: 'Austin', at: [30.27, -97.74], airports: ['AUS'] },
  { name: 'Banff', at: [51.18, -115.57], airports: ['YYC'] },
  { name: 'Barcelona', at: [41.39, 2.17], airports: ['BCN'] },
  { name: 'Belize City', at: [17.5, -88.19] },
  { name: 'Berlin', at: [52.52, 13.4], airports: ['SXF'] },
  { name: 'Boston', at: [42.36, -71.06], airports: ['BOS'] },
  { name: 'Cancún', at: [21.16, -86.85], airports: ['CUN'] },
  { name: 'Cannon Beach', at: [45.89, -123.96] },
  { name: 'Cartagena', at: [10.39, -75.48], airports: ['CTG'] },
  { name: 'Chicago', at: [41.88, -87.63], airports: ['MDW'] },
  { name: 'Columbus', at: [39.96, -83], airports: ['CMH'] },
  { name: 'Costa Maya', at: [18.73, -87.69] },
  { name: 'Cozumel', at: [20.5, -86.95] },
  { name: 'Denver', at: [39.74, -104.99], airports: ['DEN'] },
  { name: 'Dubrovnik', at: [42.65, 18.09], airports: ['DBV'] },
  { name: 'Fort Lauderdale', at: [26.12, -80.14], airports: ['FLL'] },
  { name: 'Hong Kong', at: [22.32, 114.17], airports: ['HKG'] },
  { name: 'Juneau', at: [58.3, -134.42], airports: ['JNU'] },
  { name: 'Kyoto', at: [35.01, 135.77], airports: ['KIX'] },
  { name: 'Las Vegas', at: [36.17, -115.14], airports: ['LAS'] },
  { name: 'London', at: [51.51, -0.13], airports: ['LHR', 'LGW', 'STN'] },
  {
    name: 'Los Angeles',
    at: [34.05, -118.24],
    airports: ['LAX', 'BUR', 'LGB', 'SNA', 'ONT']
  },
  { name: 'Macau', at: [22.2, 113.55] },
  { name: 'Maui', at: [20.8, -156.33], airports: ['OGG'] },
  { name: 'Milan', at: [45.46, 9.19], airports: ['LIN'] },
  { name: 'Moab', at: [38.57, -109.55] },
  { name: 'Nassau', at: [25.06, -77.34] },
  { name: 'New Orleans', at: [29.95, -90.07], airports: ['MSY'] },
  {
    name: 'NYC',
    at: [40.74, -73.99],
    airports: ['JFK', 'LGA', 'EWR']
  },
  { name: 'Paris', at: [48.86, 2.35] },
  { name: 'Pereira', at: [4.81, -75.69], airports: ['PEI'] },
  { name: 'Phoenix', at: [33.45, -112.07], airports: ['PHX'] },
  { name: 'Puerto Vallarta', at: [20.65, -105.23], airports: ['PVR'] },
  { name: 'Roatán', at: [16.32, -86.54] },
  { name: 'Rome', at: [41.9, 12.5], airports: ['FCO'] },
  { name: 'Salt Lake City', at: [40.76, -111.89], airports: ['SLC'] },
  { name: 'San Diego', at: [32.72, -117.16], airports: ['SAN'] },
  { name: 'San Francisco', at: [37.77, -122.42], airports: ['SFO', 'OAK'] },
  { name: 'San Jose', at: [37.34, -121.89], airports: ['SJC'] },
  { name: 'San Juan', at: [18.47, -66.11], airports: ['SJU'] },
  { name: 'Seattle', at: [47.61, -122.33], airports: ['SEA'] },
  { name: 'Shenzhen', at: [22.54, 114.06], airports: ['SZX'] },
  { name: 'Split', at: [43.51, 16.44], airports: ['SPU'] },
  { name: 'Spokane', at: [47.66, -117.43], airports: ['GEG'] },
  { name: 'Tel Aviv', at: [32.09, 34.78], airports: ['TLV'] },
  { name: 'Telluride', at: [37.94, -107.81] },
  { name: 'Tokyo', at: [35.68, 139.69], airports: ['NRT', 'HND'] },
  { name: 'Vancouver', at: [49.28, -123.12] },
  { name: 'Washington, DC', at: [38.9, -77.04], airports: ['DCA'] },
  { name: 'Whistler', at: [50.12, -122.96] }
]

const SKIED: readonly Place[] = [
  { name: 'Big Sky', at: [45.28, -111.4] },
  { name: 'Big White', at: [49.72, -118.93] },
  { name: 'Breckenridge', at: [39.48, -106.07] },
  { name: 'Bridger Bowl', at: [45.82, -110.9] },
  { name: 'Cervinia', at: [45.93, 7.63] },
  { name: 'Copper Mountain', at: [39.5, -106.15] },
  { name: 'Crystal Mountain', at: [46.93, -121.5] },
  { name: 'Keystone', at: [39.58, -105.94] },
  { name: 'Lake Louise', at: [51.44, -116.16] },
  { name: 'Mission Ridge', at: [47.29, -120.4] },
  { name: 'Snoqualmie', at: [47.42, -121.42] },
  { name: 'Snowbird', at: [40.58, -111.66] },
  { name: 'Solitude', at: [40.62, -111.59] },
  { name: 'Steamboat', at: [40.46, -106.8] },
  { name: 'Stevens Pass', at: [47.75, -121.09] },
  { name: 'Sun Valley', at: [43.68, -114.35] },
  { name: 'Vail', at: [39.61, -106.36] },
  { name: 'Zermatt', at: [45.98, 7.72] }
]

/** The totals in my Flighty passport. */
const PASSPORT = { flights: 345, airports: 59, miles: 484_835 }
const AROUND_THE_WORLD = 24_901

const whole = (value: number) => Math.floor(value).toLocaleString('en-US')

export interface Atlas {
  id: 'lived' | 'traveled' | 'skied'
  name: string
  places: readonly Place[]
  stats: readonly (readonly [value: string, what: string])[]
  detail: string
}

export const ATLASES: readonly Atlas[] = [
  {
    id: 'lived',
    name: 'Lived',
    places: LIVED,
    stats: [
      [whole(LIVED.length), 'places'],
      ['4', 'states']
    ],
    detail: 'Half of them are close enough to share a commute.'
  },
  {
    id: 'traveled',
    name: 'Traveled',
    places: TRAVELED,
    stats: [
      [whole(PASSPORT.flights), 'flights'],
      [whole(PASSPORT.airports), 'airports'],
      [whole(PASSPORT.miles), 'miles']
    ],
    detail: `That is ${whole(PASSPORT.miles / AROUND_THE_WORLD)} times around the world, and ${FLIGHTS['DEN-SEA']} of those flights were between Seattle and Denver.`
  },
  {
    id: 'skied',
    name: 'Skied',
    places: SKIED,
    stats: [
      [whole(SKIED.length), 'resorts'],
      ['4', 'countries'],
      ['50', 'mph top speed']
    ],
    detail:
      'The fastest run was at Steamboat, on a day with 18,341 feet of descent.'
  }
]
