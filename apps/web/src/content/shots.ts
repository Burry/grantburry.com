import evolveNarrow from '@/assets/work/evolve-rfi-narrow.avif'
import evolveWide from '@/assets/work/evolve-rfi-wide.avif'
import fireblocks from '@/assets/work/fireblocks-recovery-utility.avif'
import graduation from '@/assets/work/graduation-slide.avif'
import homebridge from '@/assets/work/homebridge-smartrent.avif'

interface Source {
  src: string
  width: number
  height: number
}

export interface Shot extends Source {
  alt: string
  /** Replaces the image on phones, where the wide one is too small to read. */
  narrow?: Source
}

// Only public screens belong here, with no customer data and no internal tools.
export const SHOTS = {
  evolve: {
    src: evolveWide,
    width: 2272,
    height: 1040,
    narrow: { src: evolveNarrow, width: 900, height: 1350 },
    alt: 'The first step of Evolve’s RFI, which asks how you would like to get started'
  },
  fireblocks: {
    src: fireblocks,
    width: 1200,
    height: 675,
    alt: 'The Recovery Utility’s start screen, with buttons to set up, verify, and recover a kit'
  },
  homebridge: {
    src: homebridge,
    width: 1200,
    height: 905,
    alt: 'The plugin’s settings in Homebridge, with a form to log in to SmartRent'
  },
  graduation: {
    src: graduation,
    width: 1920,
    height: 1080,
    alt: 'A University of Colorado Boulder slide for Grant Michael Burry, Bachelor of Science, Computer Science. His message is “Buy Bitcoin”, next to a stock photo of an older man at a laptop giving a thumbs up through a pained smile.'
  }
} satisfies Record<string, Shot>
