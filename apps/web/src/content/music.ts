import type { ShotName } from './shots'

export interface Set {
  name: string
  href: string
  detail: string
  shot: ShotName
}

export const SETS: readonly Set[] = [
  {
    name: 'Kompromat',
    href: 'https://www.youtube.com/live/X279wWkEASQ',
    detail: '2 hours and 59 minutes, live in March 2025.',
    shot: 'kompromat'
  },
  {
    name: 'Arthroscopy',
    href: 'https://www.youtube.com/live/bpKq0RMqKGc',
    detail: '2 hours and 41 minutes, live in December 2024.',
    shot: 'arthroscopy'
  }
]

export const QUIP =
  'I only DJ to feel the judgement of YouTube’s Content ID, which has yet to miss a track.'
