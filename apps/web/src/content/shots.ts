import evolveNarrow from '@/assets/work/evolve-rfi-narrow.avif'
import evolveWide from '@/assets/work/evolve-rfi-wide.avif'
import fireblocks from '@/assets/work/fireblocks-recovery-utility.avif'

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
  }
} satisfies Record<string, Shot>
