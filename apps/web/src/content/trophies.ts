import type { TrophyName } from './site'

type Point = readonly [x: number, y: number]

/** A flat shape with a front of light. The trophy gives it its depth. */
export interface Solid {
  points: readonly Point[]
  red?: boolean
}

interface Mark {
  paths: readonly string[]
  width: number
  height: number
}

export interface Trophy {
  label: string
  solids: readonly Solid[]
  /** Cut out of the front, around a point and as wide as `size`. */
  mark?: Mark & { x: number; y: number; size: number }
}

const APPLE: Mark = {
  width: 24,
  height: 24,
  paths: [
    'M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701'
  ]
}

const MT_GOX: Mark = {
  width: 556,
  height: 258,
  paths: [
    'm199 175.99h-24l4-19h24z',
    'm154 113.99-7 62h19l7-62h37l3-19h-92l-3 19z',
    'm10 94.99h20l27 47 40-47h19l-10 81h-19l6-49-40 49-28-49-6 49h-19z',
    'm406.44 96h-51.52a30.85 30.85 0 0 0 -30.7 27.78l-2.86 28.66a21.42 21.42 0 0 0 21.32 23.56h51.12a28.9 28.9 0 0 0 28.63-25l4.36-31.7a20.54 20.54 0 0 0 -20.35-23.3zm1.56 24.72-3.92 29.57a8.9 8.9 0 0 1 -8.82 7.7h-48.82a6.52 6.52 0 0 1 -6.46-7.38l4-30.19a8.56 8.56 0 0 1 8.48-7.43h48.74a6.83 6.83 0 0 1 6.8 7.73z',
    'm256.36 128-1.36 17h44v3.14a9.86 9.86 0 0 1 -9.86 9.86h-46.95a7.78 7.78 0 0 1 -7.68-9.06l3.49-20.94 1.11-7.74a7.28 7.28 0 0 1 7.21-6.26h75.51a20.56 20.56 0 0 0 -20.39-18h-51.52a30.85 30.85 0 0 0 -30.7 27.78l-2.86 28.66a21.42 21.42 0 0 0 21.32 23.56h51.12a28.9 28.9 0 0 0 28.63-25l3.17-23z',
    'm318 169 4 4s-32 43-11 54c0 0 18 8 64-26l-11-17h81l-47 54-9-14s-41 31-78 34c0 0-30 1-21-34 0 0 7-27 28-55z',
    'm481 107-9-12h-37l25 35-49 46h37l26-25 17 25h34l-29-47 29-38s32-44 31-72c0 0-1-33-52-12 0 0-44 19-67 41l3 3s78-57 87-29c0 0 8 24-46 85z'
  ]
}

/** The front of a bank. The Federal Reserve doesn’t lend out its seal. */
const BANK: Mark = {
  width: 64,
  height: 58,
  paths: [
    'M32 0 64 17V22H0V17ZM5 26H14V46H5ZM20 26H29V46H20ZM35 26H44V46H35ZM50 26H59V46H50ZM2 49H62V52H2ZM0 54H64V58H0Z'
  ]
}

const FIRST: Mark = {
  width: 20,
  height: 30,
  paths: ['M6 0H14V24H20V30H0V24H6V9H0V5Z']
}

/** The two letters of a good punch line. */
const LAUGH: Mark = {
  width: 74,
  height: 36,
  paths: [
    'M0 0H10V13H22V0H32V36H22V23H10V36H0ZM42 0H74V36H64V26H52V36H42ZM52 10V16H64V10Z'
  ]
}

const box = (x: number, y: number, width: number, height: number): Point[] => [
  [x, y],
  [x + width, y],
  [x + width, y + height],
  [x, y + height]
]

const turned = (
  points: readonly Point[],
  degrees: number,
  [x, y]: Point,
  [dx, dy]: Point
) => {
  const angle = (degrees * Math.PI) / 180
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
  return points.map(([px, py]): Point => [
    x + dx + (px - x) * cos - (py - y) * sin,
    y + dy + (px - x) * sin + (py - y) * cos
  ])
}

const octagon = (x: number, y: number, radius: number) =>
  Array.from({ length: 8 }, (_, index): Point => {
    const angle = ((index + 0.5) * Math.PI) / 4
    return [x + radius * Math.cos(angle), y + radius * Math.sin(angle)]
  })

const HANDLE: readonly Point[] = [
  [44, 42],
  [28, 42],
  [28, 69],
  [52, 90],
  [44, 98],
  [18, 74],
  [18, 32],
  [44, 32]
]

const BASE: readonly Solid[] = [
  {
    points: [
      [64, 146],
      [136, 146],
      [146, 174],
      [54, 174]
    ]
  },
  { points: box(54, 178, 92, 6), red: true }
]

/** Where the cup of a bankrupt exchange broke, from the top to the bottom. */
const CRACK: readonly Point[] = [
  [106, 18],
  [93, 42],
  [109, 56],
  [96, 82],
  [103, 106]
]

export const TROPHIES: Record<TrophyName, Trophy> = {
  cup: {
    label: 'A cup with the Apple logo',
    solids: [
      {
        points: [
          [48, 20],
          [152, 20],
          [152, 84],
          [126, 116],
          [74, 116],
          [48, 84]
        ]
      },
      { points: HANDLE },
      { points: HANDLE.map(([x, y]): Point => [200 - x, y]).toReversed() },
      { points: box(90, 120, 20, 22) },
      ...BASE
    ],
    mark: { ...APPLE, x: 100, y: 64, size: 54 }
  },
  plaque: {
    label: 'A slab with the Apple logo',
    solids: [
      {
        points: [
          [56, 40],
          [144, 16],
          [144, 142],
          [56, 142]
        ]
      },
      ...BASE
    ],
    mark: { ...APPLE, x: 100, y: 86, size: 56 }
  },
  banter: {
    label: 'A speech bubble that laughs',
    solids: [
      {
        points: [
          [44, 12],
          [156, 12],
          [170, 26],
          [170, 84],
          [156, 98],
          [124, 98],
          [124, 124],
          [96, 98],
          [44, 98],
          [30, 84],
          [30, 26]
        ]
      },
      { points: box(84, 128, 32, 14), red: true },
      ...BASE
    ],
    mark: { ...LAUGH, x: 100, y: 55, size: 84 }
  },
  flask: {
    label: 'A flask, for first place',
    solids: [
      { points: box(78, 14, 44, 10) },
      {
        points: [
          [86, 28],
          [114, 28],
          [114, 62],
          [128, 86],
          [72, 86],
          [86, 62]
        ]
      },
      {
        points: [
          [70, 90],
          [130, 90],
          [154, 132],
          [154, 142],
          [46, 142],
          [46, 132]
        ],
        red: true
      },
      ...BASE
    ],
    mark: { ...FIRST, x: 100, y: 117, size: 22 }
  },
  sign: {
    label: 'A stop sign with a bank on it',
    solids: [
      { points: octagon(100, 70, 60), red: true },
      { points: box(94, 129, 12, 13) },
      ...BASE
    ],
    mark: { ...BANK, x: 100, y: 68, size: 64 }
  },
  wreck: {
    label: 'A broken cup with the logo of Mt. Gox',
    solids: [
      { points: [[48, 18], ...CRACK, [74, 106], [48, 78]] },
      { points: HANDLE.map(([x, y]): Point => [x, y - 4]) },
      {
        points: turned(
          [...CRACK.toReversed(), [152, 18], [152, 78], [126, 106]],
          13,
          [126, 106],
          [10, 2]
        )
      },
      {
        points: [
          [176, 88],
          [186, 92],
          [178, 102]
        ],
        red: true
      },
      { points: box(90, 110, 20, 10) },
      { points: box(24, 124, 152, 50) },
      { points: box(24, 178, 152, 6), red: true }
    ],
    mark: { ...MT_GOX, x: 100, y: 149, size: 98 }
  }
}
