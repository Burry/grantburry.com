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
  'I only DJ to test YouTube’s Content ID, which has yet to miss a track. When nobody is checking, I mostly listen to these artists.'

const page = (path: string) => `https://music.apple.com/us/artist/${path}`

/** In alphabetical order, which a test checks. */
export const ARTISTS = [
  { name: '20syl', href: page('20syl/886281973') },
  { name: 'Alison Wonderland', href: page('alison-wonderland/669831761') },
  { name: 'deadmau5', href: page('deadmau5/78011850') },
  { name: 'Djrum', href: page('djrum/457834696') },
  { name: 'Elderbrook', href: page('elderbrook/736829657') },
  { name: 'Electric Mantis', href: page('electric-mantis/645930124') },
  { name: 'Flume', href: page('flume/4275634') },
  { name: 'Flying Lotus', href: page('flying-lotus/120737020') },
  { name: 'G Jones', href: page('g-jones/526152') },
  { name: 'GRiZ', href: page('griz/980722716') },
  { name: 'Justice', href: page('justice/145072812') },
  { name: 'Logic', href: page('logic/30865945') },
  { name: 'Marc Rebillet', href: page('marc-rebillet/1371625013') },
  { name: 'Max Cooper', href: page('max-cooper/77685145') },
  { name: 'Ninajirachi', href: page('ninajirachi/1210938233') },
  { name: 'Noisia', href: page('noisia/103804740') },
  { name: 'Romare', href: page('romare/504834916') },
  { name: 'Skrillex', href: page('skrillex/356545647') },
  { name: 'Throwing Snow', href: page('throwing-snow/251554881') }
] as const
