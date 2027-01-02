/** Latitude and longitude, in degrees. */
export type Spot = readonly [lat: number, lon: number]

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

type Pair = `${Airport}-${Airport}`

/** How often I flew between two airports, in either direction. Athens isn't in Flighty. */
export const FLIGHTS = {
  'AMS-DTW': 1,
  'AMS-LIN': 1,
  'ATH-JFK': 1,
  'ATL-BZN': 1,
  'ATL-LGA': 1,
  'ATL-SEA': 1,
  'ATL-SJU': 1,
  'AUS-DEN': 2,
  'AUS-SEA': 2,
  'BCN-JFK': 4,
  'BCN-SXF': 2,
  'BOI-DEN': 1,
  'BOI-PHX': 1,
  'BOI-SEA': 1,
  'BOS-DEN': 2,
  'BUR-SEA': 1,
  'BZN-MSP': 1,
  'CMH-JFK': 1,
  'CMH-LGA': 1,
  'CTG-JFK': 2,
  'CTG-PEI': 3,
  'CUN-IAH': 1,
  'CUN-JFK': 1,
  'CUN-LAX': 1,
  'CUN-SLC': 1,
  'DBV-STN': 1,
  'DEN-DTW': 1,
  'DEN-EWR': 2,
  'DEN-GEG': 1,
  'DEN-HDN': 4,
  'DEN-JFK': 7,
  'DEN-LAS': 18,
  'DEN-LAX': 3,
  'DEN-LGA': 12,
  'DEN-MDW': 2,
  'DEN-PHX': 7,
  'DEN-SEA': 75,
  'DEN-SFO': 2,
  'DEN-SLC': 4,
  'DTW-FCO': 1,
  'DTW-SEA': 1,
  'EWR-LAS': 2,
  'EWR-SEA': 2,
  'EWR-SJC': 1,
  'GEG-LAS': 2,
  'GEG-SEA': 2,
  'GEG-SJC': 1,
  'HKG-TPE': 1,
  'HND-KIX': 2,
  'IAH-SEA': 1,
  'JFK-LAS': 4,
  'JFK-LAX': 6,
  'JFK-LHR': 2,
  'JFK-PHX': 5,
  'JFK-SEA': 37,
  'JFK-SJU': 1,
  'JFK-TLV': 4,
  'LAS-LAX': 2,
  'LAS-SEA': 14,
  'LAS-SJC': 1,
  'LAS-SMF': 1,
  'LAX-OGG': 1,
  'LAX-PDX': 1,
  'LAX-PHX': 1,
  'LAX-SEA': 14,
  'LGA-MDW': 2,
  'LGA-MSP': 1,
  'LGB-PDX': 2,
  'LGW-SPU': 1,
  'LHR-LIN': 1,
  'LHR-SEA': 1,
  'MSY-PHX': 1,
  'MSY-SEA': 1,
  'NRT-PDX': 2,
  'OAK-SEA': 1,
  'OGG-SEA': 4,
  'OGG-SMF': 2,
  'ONT-SEA': 2,
  'PDX-SEA': 3,
  'PHX-PVR': 2,
  'PHX-SEA': 11,
  'PHX-SFO': 1,
  'PHX-SNA': 1,
  'SAN-SEA': 2,
  'SEA-SFO': 5,
  'SEA-SJC': 8,
  'SEA-SMF': 1,
  'SEA-SNA': 2,
  'SEA-SZX': 1,
  'SEA-TPE': 1,
  'SEA-YYC': 2
} as const satisfies Partial<Record<Pair, number>>

/** From before I kept records. */
const CHILDHOOD: readonly Pair[] = ['DCA-SEA', 'FLL-SEA', 'JNU-SEA']

/** Trips by ship, train and car, with the points where they turned. */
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
  // Rome to Paris and Amsterdam by train, which is a guess until there are
  // receipts. The flights into Rome and out of Amsterdam are on record.
  [
    [41.9, 12.5],
    [48.86, 2.35],
    [52.37, 4.9]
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
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- `Pair` has two.
  const ends = pair.split('-') as [Airport, Airport]
  return { ends, from: AIRPORTS[ends[0]], to: AIRPORTS[ends[1]], flights }
}

export const ROUTES: readonly Route[] = [
  ...Object.entries(FLIGHTS).map((entry) => routeOf(...entry)),
  ...CHILDHOOD.map((pair) => routeOf(pair, 0))
]
