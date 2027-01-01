import evolveNarrow from '@/assets/work/evolve-rfi-narrow.avif'
import evolveWide from '@/assets/work/evolve-rfi-wide.avif'
import fireblocksNarrow from '@/assets/work/fireblocks-relay-narrow.avif'
import fireblocksWide from '@/assets/work/fireblocks-relay-wide.avif'
import graduation from '@/assets/work/graduation-slide.avif'
import veil from '@/assets/work/mark-of-the-veil.avif'
import slopulator from '@/assets/work/slopulator.avif'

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
    src: fireblocksWide,
    width: 2272,
    height: 946,
    narrow: { src: fireblocksNarrow, width: 1100, height: 897 },
    alt: 'Recovery Relay and the offline Recovery Utility side by side. Each shows a QR code for the other to scan, next to a camera view of someone making a peace sign, and a banner in the Utility asks them to disconnect from the network.'
  },
  slopulator: {
    src: slopulator,
    width: 1200,
    height: 600,
    alt: 'Slopulator. Artisanal Arithmetic. The frontier intelligence, real money, and electricity it takes to work out 2 + 2.'
  },
  veil: {
    src: veil,
    width: 1200,
    height: 600,
    alt: 'The title screen of Mark of the Veil, where a purple unicorn with a rifle looks out over a ruined city beside his starfighter'
  },
  graduation: {
    src: graduation,
    width: 1920,
    height: 1080,
    alt: 'A University of Colorado Boulder slide for Grant Michael Burry, Bachelor of Science, Computer Science. His message is “Buy Bitcoin”, next to a stock photo of an older man at a laptop giving a thumbs up through a pained smile.'
  }
} satisfies Record<string, Shot>

export type ShotName = keyof typeof SHOTS
