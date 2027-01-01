export const SITE = {
  name: 'Grant Burry',
  url: 'https://grantburry.com',
  description: 'I make things with computers, and sometimes they work.',
  source: 'https://github.com/Burry/grantburry.com'
}

export interface Job {
  name: string
  href: string
  role: string
  detail?: string
}

export const JOBS: readonly Job[] = [
  {
    name: 'Evolve',
    href: 'https://evolve.com',
    role: 'Now',
    detail:
      'Helping build software that makes vacation rentals easy for everyone.'
  },
  {
    name: 'Me4U',
    href: 'https://app.me4u.ai/home/me4u_grant',
    role: 'Co-founder',
    detail:
      'Using AI to build meaningful connections between creators and their fans.'
  }
]

export const PREVIOUS_JOBS: readonly Job[] = [
  { name: 'Fireblocks', href: 'https://fireblocks.com', role: 'Software' },
  { name: 'BigSpring', href: 'https://www.bigspring.io', role: 'Software' },
  { name: 'VMware', href: 'https://www.vmware.com', role: 'Software' }
]

export const LINKS = [
  {
    id: 'email',
    name: 'Email',
    handle: 'grant@burry.me',
    href: 'mailto:grant@burry.me?subject=Hello!'
  },
  {
    id: 'linkedin',
    name: 'LinkedIn',
    handle: 'in/burry',
    href: 'https://www.linkedin.com/in/burry/'
  },
  {
    id: 'github',
    name: 'GitHub',
    handle: 'Burry',
    href: 'https://github.com/Burry'
  },
  {
    id: 'x',
    name: 'X',
    handle: '@grantburry',
    href: 'https://x.com/grantburry'
  },
  {
    id: 'cash',
    name: 'Cash App',
    handle: '$grant',
    href: 'https://cash.app/$grant'
  },
  {
    id: 'fbi',
    name: 'Arrest me',
    handle: 'tips.fbi.gov',
    href: 'https://tips.fbi.gov'
  }
] as const

export type LinkId = (typeof LINKS)[number]['id']

export const DESCRIPTORS = [
  'Datacenter arsonist',
  'Spaghetti programmer',
  'Middle school science fair winner',
  'Involuntary IT specialist',
  'Proud cube-earther',
  'Free market communist',
  'GameStop shareholder',
  'Two-time marathon spectator',
  'Skilled ramen microwaver',
  'Featured on 10+ intelligence agency watchlists'
] as const
