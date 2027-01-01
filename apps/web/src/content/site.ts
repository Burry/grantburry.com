import type { LogoName } from './logos'
import type { ShotName } from './shots'

export const SITE = {
  name: 'Grant Burry',
  url: 'https://grantburry.com',
  /** The headline, and what the picture in a link preview says. */
  description: 'I build products, agentic systems, and other liabilities.',
  /** What search results and link previews say under the name. */
  summary:
    'My work at Evolve, Me4U, Fireblocks, and elsewhere, the stack I build it with, and a few side quests.',
  source: 'https://github.com/Burry/grantburry.com'
}

export const INTRO =
  'I take ideas from a blank page to something people pay for, through the interface, the infrastructure, and the growth experiments in between. I’ve done it at startups I co-founded and at companies like Evolve, Fireblocks, and VMware, and these days I vibe code the whole thing.'

export const RESUME = 'https://burry.link/resume'

export interface Job {
  name: LogoName
  /** Left out when there is nothing worth linking to. */
  href?: string
  when: string
  detail: string
}

/** The only one that is still going. */
export const JOB: Job = {
  name: 'Evolve',
  href: 'https://evolve.com',
  when: 'Since 2024',
  detail:
    'I build the platform Evolve’s internal AI agents run on, with the tools, memory, evals, and tracing it takes to trust one with real work. I also rebuilt the acquisition funnel and the onboarding flow behind it, which together added about $8.5M in annualized booking revenue.'
}

/** What the write-up below is about. */
export const RFI = 'https://start.evolve.com'

/** The write-up that sits under Evolve. */
export const ARTICLE = {
  title: 'How a hackathon rebuilt Evolve’s front door',
  href: 'https://burry.blog/how-a-hackathon-rebuilt-evolves-front-door-d4249ba41c63',
  detail:
    'Evolve’s RFI (request for information) flow is the top of its acquisition funnel, where visitors turn into leads. I wrote about rebuilding it at a hackathon and then spending a year on experimentation, Web Vitals, and reliability to raise the lead conversion rate.',
  results: [
    ['+250 bps', 'cumulative lift in leads'],
    ['20%', 'peak conversion rate, a two-year record'],
    ['+$3M', 'annualized booking revenue']
  ]
} as const

/** The open source half of the Fireblocks work. */
export const RECOVERY = {
  name: 'Recovery Utility and Relay',
  href: 'https://github.com/fireblocks/recovery',
  detail:
    'The Utility holds the keys on an offline machine, and trades QR codes with the Relay on one that is online. Both are open source on GitHub.'
} as const

export const PREVIOUS_JOBS: readonly Job[] = [
  {
    name: 'Me4U',
    when: 'Co-founder, 2023 to 2024',
    detail:
      'I co-founded an AI platform for creators and led its engineering through pre-seed, which meant multimodal chat with a memory, voices that could talk back, and billing for the thousands of people who showed up.'
  },
  {
    name: 'Fireblocks',
    href: 'https://www.fireblocks.com',
    when: '2022 to 2023',
    detail:
      'Custody integrations for institutions, and an airgapped key recovery system that secures billions of dollars in digital assets.'
  },
  {
    name: 'BigSpring',
    // BigSpring is called Reps now, and its old domain no longer answers.
    href: 'https://reps.ai',
    when: '2021 to 2022',
    detail:
      'A work-readiness platform for customers like Google, Uber, and AXA, from video streaming to the CMS behind it.'
  },
  {
    name: 'VMware',
    href: 'https://www.vmware.com',
    when: '2017 to 2021',
    detail:
      'The partner program’s web apps, and integrations with Slack, Intercom, and Salesforce that sped up frontline support.'
  },
  {
    name: 'Pallet',
    when: 'Co-founder, 2018 to 2020',
    detail:
      'Pallet was a procurement marketplace for construction that I co-founded in college, and there is a patent application to show for it.'
  }
]

export interface Project {
  name: string
  href?: string
  detail: string
  /** Only for one that is worth looking at. */
  shot?: ShotName
}

export const SCHOOL = {
  name: 'University of Colorado Boulder',
  href: 'https://www.colorado.edu',
  when: 'Class of 2020',
  // The middle part opens the graduation slide.
  detail: [
    'I ',
    'B.S.',
    '’d my way through computer science with Stack Overflow, uphill both ways in the snow, before we had AI tab completion.'
  ]
} as const

export const PROJECTS: readonly Project[] = [
  {
    name: 'Mark of the Veil',
    href: 'https://mark-of-the-veil.burry.io',
    shot: 'veil',
    detail:
      'An eight-chapter action game for the browser, which began as one prompt to see how far a single pass of vibe coding could get.'
  },
  {
    name: 'BRRR.money',
    detail:
      'An experimental trading system run by agents, which grew out of a viral novelty site that more than a million people visited for some reason.'
  },
  {
    name: 'Panic Button',
    detail:
      'An obnoxious alerting system that reports urgent problems through the speakers, the lights, the HVAC, and the telephone.'
  },
  {
    name: 'Plex Theme for Organizr',
    href: 'https://github.com/Burry/Organizr-Plex-Theme',
    detail:
      'A theme that makes the Organizr home server dashboard look like Plex, and somehow my most starred repository.'
  },
  {
    name: 'Sigmaker',
    href: 'https://sigmaker.app',
    detail:
      'A generator for email signatures, so that nobody has to write HTML for Outlook by hand.'
  },
  {
    name: 'homebridge-smartrent',
    href: 'https://github.com/Burry/homebridge-smartrent',
    detail:
      'A plugin that put the locks, switches, and sensors of SmartRent apartments in Apple HomeKit, until I moved out of mine.'
  },
  {
    name: 'Everything else',
    detail:
      'I build most things in private now, since distribution is the moat and AI will copy any source code it can read. The cease and desist I got from the Federal Reserve also taught me some discretion.'
  }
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
    id: 'resume',
    name: 'Résumé',
    handle: 'burry.link/resume',
    href: RESUME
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
  'Middle manager of agents',
  'Datacenter arsonist',
  'Spaghetti prompter',
  'Reluctant human in the loop',
  'Middle school science fair winner',
  'Involuntary IT specialist',
  'Proud cube-earther',
  'Free market communist',
  'GameStop shareholder',
  'Two-time marathon spectator',
  'Skilled ramen microwaver',
  'Featured on 10+ intelligence agency watchlists'
] as const
