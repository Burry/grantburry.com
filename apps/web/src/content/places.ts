/** Latitude and longitude, in degrees. */
export type Spot = readonly [lat: number, lon: number]

export interface Place {
  name: string
  at: Spot
  /** The airports that lead there. */
  airports?: readonly Airport[]
}

const AIRPORTS = {
  AMS: [52.31, 4.76],
  ATH: [37.94, 23.94],
  ATL: [33.64, -84.43],
  AUS: [30.19, -97.67],
  BCN: [41.3, 2.08],
  BOI: [43.56, -116.22],
  BOS: [42.36, -71.01],
  BUR: [34.2, -118.36],
  BZN: [45.78, -111.15],
  CMH: [40, -82.89],
  CTG: [10.44, -75.51],
  CUN: [21.04, -86.88],
  DBV: [42.56, 18.27],
  DCA: [38.85, -77.04],
  DEN: [39.86, -104.67],
  DTW: [42.21, -83.35],
  EWR: [40.69, -74.17],
  FCO: [41.8, 12.24],
  FLL: [26.07, -80.15],
  GEG: [47.62, -117.53],
  HDN: [40.48, -107.22],
  HKG: [22.31, 113.92],
  HND: [35.55, 139.78],
  IAH: [29.98, -95.34],
  JFK: [40.64, -73.78],
  JNU: [58.35, -134.58],
  KIX: [34.43, 135.24],
  LAS: [36.08, -115.15],
  LAX: [33.94, -118.41],
  LGA: [40.78, -73.87],
  LGB: [33.82, -118.15],
  LGW: [51.15, -0.18],
  LHR: [51.47, -0.46],
  LIN: [45.45, 9.28],
  MDW: [41.79, -87.75],
  MSP: [44.88, -93.22],
  MSY: [29.99, -90.26],
  NRT: [35.76, 140.39],
  OAK: [37.72, -122.22],
  OGG: [20.9, -156.43],
  ONT: [34.06, -117.6],
  PDX: [45.59, -122.6],
  PEI: [4.81, -75.74],
  PHX: [33.43, -112.01],
  PVR: [20.68, -105.25],
  SAN: [32.73, -117.19],
  SEA: [47.45, -122.31],
  SFO: [37.62, -122.38],
  SJC: [37.36, -121.93],
  SJU: [18.44, -66],
  SLC: [40.79, -111.98],
  SMF: [38.7, -121.59],
  SNA: [33.68, -117.87],
  SPU: [43.54, 16.3],
  STN: [51.89, 0.24],
  SXF: [52.38, 13.52],
  SZX: [22.64, 113.81],
  TLV: [32.01, 34.89],
  TPE: [25.08, 121.23],
  YYC: [51.11, -114.02]
} as const satisfies Record<string, Spot>

export type Airport = keyof typeof AIRPORTS

/** How often I flew between two airports, in either direction. */
const FLIGHTS: Partial<Record<`${Airport}-${Airport}`, number>> = {
  'AMS-DTW': 1,
  'AMS-LIN': 1,
  'ATH-JFK': 1,
  'ATL-BZN': 1,
  'ATL-LGA': 1,
  'ATL-SEA': 1,
  'ATL-SJU': 1,
  'AUS-DEN': 2,
  'BCN-JFK': 2,
  'BCN-SXF': 2,
  'BOI-DEN': 1,
  'BOI-SEA': 1,
  'BOS-DEN': 2,
  'BUR-SEA': 1,
  'BZN-MSP': 1,
  'CMH-JFK': 1,
  'CMH-LGA': 1,
  'CTG-JFK': 2,
  'CTG-PEI': 2,
  'CUN-IAH': 1,
  'CUN-JFK': 1,
  'CUN-LAX': 1,
  'CUN-SLC': 1,
  'DBV-STN': 1,
  'DEN-DTW': 1,
  'DEN-EWR': 2,
  'DEN-GEG': 1,
  'DEN-HDN': 4,
  'DEN-JFK': 3,
  'DEN-LAS': 15,
  'DEN-LAX': 3,
  'DEN-LGA': 10,
  'DEN-MDW': 2,
  'DEN-PHX': 6,
  'DEN-SEA': 63,
  'DEN-SFO': 2,
  'DEN-SLC': 4,
  'DTW-FCO': 1,
  'DTW-SEA': 1,
  'EWR-LAS': 2,
  'EWR-SEA': 2,
  'EWR-SJC': 1,
  'GEG-LAS': 1,
  'GEG-SEA': 2,
  'HKG-TPE': 1,
  'HND-KIX': 2,
  'IAH-SEA': 1,
  'JFK-LAS': 4,
  'JFK-LAX': 5,
  'JFK-LHR': 2,
  'JFK-PHX': 5,
  'JFK-SEA': 35,
  'JFK-SJU': 1,
  'JFK-TLV': 4,
  'LAS-LAX': 1,
  'LAS-SEA': 10,
  'LAS-SJC': 1,
  'LAX-OGG': 1,
  'LAX-PDX': 1,
  'LAX-PHX': 1,
  'LAX-SEA': 14,
  'LGA-MDW': 2,
  'LGA-MSP': 1,
  'LGB-PDX': 1,
  'LGW-SPU': 1,
  'LHR-LIN': 1,
  'LHR-SEA': 1,
  'MSY-PHX': 1,
  'MSY-SEA': 1,
  'NRT-PDX': 2,
  'OAK-SEA': 1,
  'OGG-SEA': 3,
  'OGG-SMF': 1,
  'ONT-SEA': 2,
  'PDX-SEA': 2,
  'PHX-PVR': 2,
  'PHX-SEA': 11,
  'PHX-SFO': 1,
  'PHX-SNA': 1,
  'SAN-SEA': 2,
  'SEA-SFO': 6,
  'SEA-SJC': 8,
  'SEA-SMF': 1,
  'SEA-SNA': 2,
  'SEA-SZX': 1,
  'SEA-TPE': 1,
  'SEA-YYC': 2
}

/** From before I kept records. These are on the globe, but not in the totals. */
const CHILDHOOD = ['DCA-SEA', 'FLL-SEA', 'JNU-SEA'] as const

/** Trips by ship and by car, with the points where they turned. */
export const SURFACE: readonly (readonly Spot[])[] = [
  // A cruise from Fort Lauderdale around Cuba, to Costa Maya, Cozumel, Belize
  // City and Roatán, and back.
  [
    [26.07, -80.1],
    [24.9, -80.1],
    [24.2, -81.6],
    [23.4, -84],
    [22.2, -85.6],
    [20.3, -86.5],
    [18.73, -87.6],
    [20.4, -87.05],
    [18.6, -87.3],
    [17.5, -88.15],
    [16.32, -86.54],
    [19.3, -85.4],
    [22.2, -85.6]
  ],
  // Fort Lauderdale to Nassau.
  [
    [26.07, -80.1],
    [25.08, -77.34]
  ],
  // Split to Dubrovnik.
  [
    [43.5, 16.44],
    [42.95, 16.6],
    [42.65, 18.05]
  ],
  // Seattle to Vancouver and Whistler.
  [
    [47.61, -122.33],
    [49.28, -123.12],
    [50.12, -122.96]
  ],
  // Seattle to Cannon Beach.
  [
    [47.61, -122.33],
    [45.89, -123.96]
  ],
  // Calgary to Banff.
  [
    [51.11, -114.02],
    [51.18, -115.57]
  ]
]

export interface Route {
  ends: readonly [Airport, Airport]
  from: Spot
  to: Spot
  flights: number
}

function routeOf(pair: string, flights: number): Route {
  const ends = pair.split('-') as [Airport, Airport]
  return { ends, from: AIRPORTS[ends[0]], to: AIRPORTS[ends[1]], flights }
}

const FLOWN = Object.entries(FLIGHTS).map((entry) => routeOf(...entry))
export const ROUTES: readonly Route[] = [
  ...FLOWN,
  ...CHILDHOOD.map((pair) => routeOf(pair, 0))
]

const LIVED: readonly Place[] = [
  { name: 'Bothell', at: [47.76, -122.21] },
  { name: 'Woodinville', at: [47.75, -122.16] },
  { name: 'Bellevue', at: [47.61, -122.2] },
  { name: 'Issaquah', at: [47.53, -122.03] },
  { name: 'Boulder', at: [40.01, -105.27] },
  { name: 'Denver', at: [39.74, -104.99] },
  { name: 'Sunnyvale', at: [37.37, -122.04] },
  { name: 'Manhattan', at: [40.78, -73.97] }
]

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
    name: 'New York',
    at: [40.74, -73.99],
    airports: ['JFK', 'LGA', 'EWR']
  },
  { name: 'Osaka', at: [34.69, 135.5], airports: ['KIX'] },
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

const RADIANS = Math.PI / 180
const EARTH_IN_MILES = 3958.8

function miles([a, b]: Spot, [c, d]: Spot) {
  const [lat1, lon1, lat2, lon2] = [a, b, c, d].map((x) => x * RADIANS) as [
    number,
    number,
    number,
    number
  ]
  const half =
    Math.sin((lat2 - lat1) / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin((lon2 - lon1) / 2) ** 2
  return 2 * EARTH_IN_MILES * Math.asin(Math.sqrt(half))
}

const sum = (values: number[]) => values.reduce((total, value) => total + value)
const flights = sum(FLOWN.map((route) => route.flights))
const distance = sum(
  FLOWN.map(({ from, to, flights }) => flights * miles(from, to))
)
const airports = new Set(FLOWN.flatMap(({ ends }) => ends)).size
const whole = (value: number) => Math.round(value).toLocaleString('en-US')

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
      [whole(flights), 'flights'],
      [whole(airports), 'airports'],
      [whole(Math.round(distance / 1000) * 1000), 'miles']
    ],
    detail: `That is ${whole(distance / (2 * Math.PI * EARTH_IN_MILES))} times around the world since 2011, and ${FLIGHTS['DEN-SEA']} of those flights were between Seattle and Denver.`
  },
  {
    id: 'skied',
    name: 'Skied',
    places: SKIED,
    stats: [
      [whole(SKIED.length), 'resorts'],
      ['4', 'countries'],
      ['49.9', 'mph top speed']
    ],
    detail:
      'The fastest run was at Steamboat, on a day with 18,341 feet of descent.'
  }
]
