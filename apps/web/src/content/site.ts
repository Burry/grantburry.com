import type { LogoName } from './logos'
import type { ProjectName } from './project-marks'
import type { ShotName } from './shots'

export const SITE = {
  name: 'Grant Burry',
  url: 'https://grantburry.com',
  /** The headline, and what the picture in a link preview says. */
  description: 'I build products, agentic systems, and other liabilities.',
  /** What search results and link previews say under the name. */
  summary:
    'My work at Evolve, Me4U, Fireblocks, and elsewhere, the stack I build it with, and a few side quests.',
  source: 'https://github.com/Burry/grantburry.com',
  profile: 'https://github.com/Burry',
  /** What search engines hear about, and nobody else sees. */
  topics: [
    'AI agents',
    'Growth engineering',
    'TypeScript',
    'React',
    'WebGPU',
    'Cloudflare Workers',
    'PostgreSQL'
  ]
}

/** The sections of the page, in order. The menus and the terminal list them. */
export const SECTIONS = [
  { id: 'work', name: 'Work' },
  { id: 'stack', name: 'Stack' },
  { id: 'projects', name: 'Projects' },
  { id: 'awards', name: 'Awards' },
  { id: 'places', name: 'Places' },
  { id: 'music', name: 'Music' },
  { id: 'links', name: 'Links' }
] as const

export const INTRO =
  'I take ideas from prompt to revenue, through interface, infrastructure, and the growth experiments in between. I’ve built startups and worked with world-class teams at companies like Evolve, Fireblocks, and VMware.'

export const RESUME = 'https://burry.link/resume'

/** Something that came out of a job, inside the card of the company. */
export interface Result {
  title: string
  href: string
  detail: string
  figures?: readonly (readonly [value: string, label: string])[]
  shot: ShotName
}

export interface Job {
  name: LogoName
  /** Left out when there is nothing worth linking to. */
  href?: string
  when: string
  detail: string
  /** Words in `detail` that lead somewhere. */
  proof?: { words: string; href: string }
  results?: readonly Result[]
  /** For a job without results. */
  shot?: ShotName
  /** Shares a row with the next one. */
  small?: boolean
}

/** The only one that is still going. */
export const JOB: Job = {
  name: 'Evolve',
  href: 'https://evolve.com',
  when: 'Since 2024',
  detail:
    'I build the platform behind Eva, Evolve’s internal AI agent, with the evals, tracing, and sandboxes it takes to trust one with real work. I also rebuilt the acquisition funnel and the onboarding flow behind it, which together added about $8.5M in annualized booking revenue.',
  results: [
    {
      title: 'Eva, an agent the whole company teaches',
      href: 'https://lnkd.in/p/gp_aFZWd',
      detail:
        'Eva works in Slack, on the web, and from the command line, with access that follows each team and role. Skills, tools, and memory live on one shared platform, so what one person teaches Eva, everyone else can use. Our CTO wrote about its first six months on LinkedIn.',
      figures: [
        ['100+', 'people use it, without a mandate'],
        ['56', 'skills, mostly from the people who use them'],
        ['262', 'tools across more than a dozen systems']
      ],
      shot: 'eva'
    },
    {
      title: 'How a hackathon rebuilt Evolve’s front door',
      href: 'https://burry.blog/how-a-hackathon-rebuilt-evolves-front-door-d4249ba41c63',
      detail:
        'Evolve’s RFI (request for information) flow is the top of its acquisition funnel, where visitors turn into leads. I wrote about rebuilding it at a hackathon and then spending a year on experimentation, Web Vitals, and reliability to raise the lead conversion rate.',
      figures: [
        ['+250 bps', 'cumulative lift in leads'],
        ['20%', 'peak conversion rate, a two\u2011year record'],
        ['+$3M', 'annualized booking revenue']
      ],
      shot: 'rfi'
    }
  ]
}

export const PREVIOUS_JOBS: readonly Job[] = [
  {
    name: 'Me4U',
    when: 'Co-founder, 2023 to 2024',
    detail:
      'I co-founded an AI platform for creators and led its engineering through pre-seed, which meant multimodal chat with a memory, voices that could talk back, and billing for the thousands of people who showed up.',
    shot: 'me4u'
  },
  {
    name: 'Fireblocks',
    href: 'https://www.fireblocks.com',
    when: '2022 to 2023',
    detail:
      'Custody integrations for institutions, and an air-gapped key recovery system that secures billions of dollars in digital assets.',
    results: [
      {
        title: 'Recovery Utility and Relay',
        href: 'https://github.com/fireblocks/recovery',
        detail:
          'The Utility holds the keys on an air-gapped machine, and trades QR codes with the Relay on one that is online. Both are open source on GitHub.',
        shot: 'fireblocks'
      }
    ]
  },
  {
    name: 'BigSpring',
    // BigSpring is called Reps now, and its old domain no longer answers.
    href: 'https://reps.ai',
    when: '2021 to 2022',
    detail:
      'A work-readiness platform for customers like Google, Uber, and AXA, from video streaming to the CMS behind it.',
    shot: 'bigspring'
  },
  {
    name: 'VMware',
    href: 'https://www.vmware.com',
    when: '2017 to 2021',
    detail:
      'The partner program’s web apps, and integrations with Slack, Intercom, and Salesforce that sped up frontline support.',
    shot: 'vmware',
    small: true
  },
  {
    name: 'Pallet',
    when: 'Co-founder, 2018 to 2020',
    detail:
      'Pallet was a procurement marketplace for construction that I co-founded in college. We applied for patent US20200242174A1.',
    proof: {
      words: 'US20200242174A1',
      href: 'https://patents.google.com/patent/US20200242174A1/en'
    },
    shot: 'pallet',
    small: true
  }
]

export const JOBS: readonly Job[] = [JOB, ...PREVIOUS_JOBS]

export interface Project {
  name: ProjectName
  href?: string
  when: string
  detail: string
  shot: ShotName
  /** What shows when someone turns the card over. */
  back?: { detail: string; shot: ShotName }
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

/** The newest first. The page puts those with a picture in front. */
export const PROJECTS: readonly Project[] = [
  {
    name: 'Mark of the Veil',
    href: 'https://mark-of-the-veil.burry.io',
    when: '2026',
    shot: 'veil',
    detail:
      'An eight-chapter action game for the browser, which began as a test of vibe coding with friends through a group chat.'
  },
  {
    name: 'BRRR.money',
    when: '2026',
    shot: 'console',
    detail:
      'An experimental trading system run by agents, who work around the clock so that I don’t have to.',
    back: {
      shot: 'printer',
      detail:
        'It began as a viral meme, which over a million people visited for some reason.'
    }
  },
  {
    name: 'Panic Button',
    when: '2023',
    shot: 'panic',
    detail:
      'An obnoxious alerting system that reports urgent problems through the speakers, the lights, the HVAC, and the telephone.'
  },
  {
    name: 'homebridge-smartrent',
    href: 'https://github.com/Burry/homebridge-smartrent',
    when: '2022',
    shot: 'homebridge',
    detail:
      'A plugin that put the locks, switches, and sensors of SmartRent apartments in Apple HomeKit, until I moved out of mine.'
  },
  {
    name: 'Sigmaker',
    href: 'https://sigmaker.app',
    when: '2019',
    shot: 'sigmaker',
    detail:
      'A generator for email signatures, so that nobody has to write HTML for Outlook by hand.'
  },
  {
    name: 'Plex Theme for Organizr',
    href: 'https://github.com/Burry/Organizr-Plex-Theme',
    when: '2018',
    shot: 'plex',
    detail:
      'A theme that makes the Organizr home server dashboard look like Plex, and somehow my most starred repository.'
  }
]

export type TrophyName =
  'cup' | 'plaque' | 'banter' | 'flask' | 'sign' | 'wreck'

export interface Award {
  name: string
  detail: string
  trophy: TrophyName
}

export const AWARDS: readonly Award[] = [
  { name: 'WWDC 2012', detail: 'Student Scholarship Winner', trophy: 'cup' },
  { name: 'WWDC 2016', detail: 'Student Scholarship Winner', trophy: 'plaque' },
  { name: 'Hackathon 2025', detail: 'Banter Champion', trophy: 'banter' },
  { name: '7th Grade', detail: 'Science Fair Winner', trophy: 'flask' },
  {
    name: 'Federal Reserve',
    detail: 'Cease\u00A0&\u00A0Desist Recipient',
    trophy: 'sign'
  },
  { name: 'MT.GOX', detail: 'Bankruptcy Creditor', trophy: 'wreck' }
]

export const LINKS = [
  {
    id: 'email',
    name: 'Email',
    handle: 'grant@burry.me',
    href: 'mailto:grant@burry.me?subject=Hello!'
  },
  {
    id: 'meet',
    name: 'Meet',
    handle: 'Find a time',
    href: 'https://fantastical.app/burry/grant'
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
    href: SITE.profile
  },
  {
    id: 'x',
    name: 'X',
    handle: '@grantburry',
    href: 'https://x.com/grantburry'
  },
  {
    id: 'wallet',
    name: 'Wallet',
    handle: 'grantburry.eth',
    href: 'https://app.ens.domains/grantburry.eth'
  },
  {
    id: 'resume',
    name: 'Résumé',
    handle: 'burry.link/resume',
    href: RESUME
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
