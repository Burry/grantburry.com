import arthroscopy from '@/assets/music/arthroscopy.avif'
import arthroscopyClip from '@/assets/music/arthroscopy.mp4'
import kompromat from '@/assets/music/kompromat.avif'
import kompromatClip from '@/assets/music/kompromat.mp4'
import bigspringNarrow from '@/assets/work/bigspring-narrow.avif'
import bigspringNarrowClip from '@/assets/work/bigspring-narrow.mp4'
import bigspringWide from '@/assets/work/bigspring-wide.avif'
import bigspringWideClip from '@/assets/work/bigspring-wide.mp4'
import consolePicture from '@/assets/work/brrr-console.avif'
import consoleClip from '@/assets/work/brrr-console.mp4'
import printerNarrow from '@/assets/work/brrr-meme-narrow.avif'
import printerNarrowClip from '@/assets/work/brrr-meme-narrow.mp4'
import printerWide from '@/assets/work/brrr-meme-wide.avif'
import printerWideClip from '@/assets/work/brrr-meme-wide.mp4'
import eva from '@/assets/work/eva.avif'
import evaClip from '@/assets/work/eva.mp4'
import evolveNarrow from '@/assets/work/evolve-rfi-narrow.avif'
import evolveNarrowClip from '@/assets/work/evolve-rfi-narrow.mp4'
import evolveWide from '@/assets/work/evolve-rfi-wide.avif'
import evolveWideClip from '@/assets/work/evolve-rfi-wide.mp4'
import fireblocksNarrow from '@/assets/work/fireblocks-relay-narrow.avif'
import fireblocksWide from '@/assets/work/fireblocks-relay-wide.avif'
import graduation from '@/assets/work/graduation-slide.avif'
import homebridge from '@/assets/work/homebridge.avif'
import homebridgeClip from '@/assets/work/homebridge.mp4'
import veil from '@/assets/work/mark-of-the-veil.avif'
import veilClip from '@/assets/work/mark-of-the-veil.mp4'
import me4uNarrow from '@/assets/work/me4u-narrow.avif'
import me4uNarrowClip from '@/assets/work/me4u-narrow.mp4'
import me4uWide from '@/assets/work/me4u-wide.avif'
import me4uWideClip from '@/assets/work/me4u-wide.mp4'
import palletNarrow from '@/assets/work/pallet-narrow.avif'
import palletWide from '@/assets/work/pallet-wide.avif'
import panic from '@/assets/work/panic-button.avif'
import panicClip from '@/assets/work/panic-button.mp4'
import plex from '@/assets/work/plex-theme.avif'
import plexClip from '@/assets/work/plex-theme.mp4'
import sigmaker from '@/assets/work/sigmaker.avif'
import sigmakerClip from '@/assets/work/sigmaker.mp4'
import vmware from '@/assets/work/vmware.avif'

interface Source {
  src: string
  width: number
  height: number
  /** A silent recording of the same screens, at the same size. */
  clip?: string
}

export interface Shot extends Source {
  alt: string
  /** Replaces the image on upright phones, where the wide one is too small. */
  narrow?: Source
}

// Nothing here shows customer data. Eva is the only internal tool.
export const SHOTS = {
  rfi: {
    src: evolveWide,
    width: 2880,
    height: 1530,
    clip: evolveWideClip,
    narrow: {
      src: evolveNarrow,
      width: 1170,
      height: 1980,
      clip: evolveNarrowClip
    },
    alt: 'Evolve’s RFI, one question at a time. It asks how you would like to get started, then about the property, its bedrooms and address, how it is rented out today and how soon you want to start, and ends with a short contact form.'
  },
  eva: {
    src: eva,
    width: 1280,
    height: 720,
    clip: evaClip,
    alt: 'Eva next to a demo listing in Evolve’s internal app. Asked to rewrite the headline and the summary and to add a coffee maker, it stages each change for review. Asked how the listing performs, it answers with charts, a table, and a map of the local market.'
  },
  fireblocks: {
    src: fireblocksWide,
    width: 2272,
    height: 946,
    narrow: { src: fireblocksNarrow, width: 1100, height: 897 },
    alt: 'Recovery Relay and the offline Recovery Utility side by side. Each shows a QR code for the other to scan, next to a camera view of someone making a peace sign, and a banner in the Utility asks them to disconnect from the network.'
  },
  me4u: {
    src: me4uWide,
    width: 2960,
    height: 1500,
    clip: me4uWideClip,
    narrow: {
      src: me4uNarrow,
      width: 1184,
      height: 1800,
      clip: me4uNarrowClip
    },
    alt: 'Three screens of the Me4U app, rebuilt from a recording. Creators to browse, a chat that remembers what it was told about skiing and EDM, and an upgrade to Me4U Premium with a 100% employee discount, paid for with a made-up card.'
  },
  bigspring: {
    src: bigspringWide,
    width: 2368,
    height: 1176,
    clip: bigspringWideClip,
    narrow: {
      src: bigspringNarrow,
      width: 592,
      height: 1176,
      clip: bigspringNarrowClip
    },
    alt: 'Four screens of the BigSpring app. A home page with a ProScore of 14 and a skill called “How to not run a central bank”, a finished survey, a video lesson on SQL tables, and a trophy that has to wait for two missed cards.'
  },
  vmware: {
    src: vmware,
    width: 1860,
    height: 930,
    alt: 'A VMware office building in the sun, with the white VMware logo on its roof and a curved glass tower at its corner.'
  },
  pallet: {
    src: palletWide,
    width: 2048,
    height: 1024,
    narrow: { src: palletNarrow, width: 1324, height: 1024 },
    alt: 'The front page of Pallet as it looked in 2018, with drawings in place of its missing pictures. It has a search field, categories such as soil testing and lumber, and construction projects that suppliers could raise a hand for.'
  },
  veil: {
    src: veil,
    width: 1600,
    height: 800,
    clip: veilClip,
    alt: 'A boss fight in Mark of the Veil. A purple unicorn in a leather harness shoots at the Skybell Seraph, a winged bell with a halo of blue light, between the towers of a ruined city at night, until it falls.'
  },
  console: {
    src: consolePicture,
    width: 1176,
    height: 1226,
    clip: consoleClip,
    alt: 'A trading console with made-up prices. A chart follows bitcoin above its strike while a clock counts down, and below it are the depth of the market and the order book.'
  },
  printer: {
    src: printerWide,
    width: 1600,
    height: 880,
    clip: printerWideClip,
    narrow: {
      src: printerNarrow,
      width: 1104,
      height: 1504,
      clip: printerNarrowClip
    },
    alt: 'The “money printer go brrr” meme as a web page. A furious pink man in a suit cranks a press that spits out dollar bills, below a stock chart, and next to a slider that makes him faster.'
  },
  panic: {
    src: panic,
    width: 1600,
    height: 1000,
    clip: panicClip,
    alt: 'The button of Panic Button. A gray hexagon says ARM, turns red and says PANIC, pulses while the alarm goes out, and ends with a checkmark.'
  },
  homebridge: {
    src: homebridge,
    width: 1600,
    height: 1000,
    clip: homebridgeClip,
    alt: 'The plugin at work in Homebridge, with a made-up apartment. The front door unlocks, and the lights in the living room, the hallway, and the kitchen go on and off.'
  },
  sigmaker: {
    src: sigmaker,
    width: 1600,
    height: 1000,
    clip: sigmakerClip,
    alt: 'Sigmaker, with a form on the left and the signature on the right. Jon Doe, Chief Executive Dog Walker at Pyramid Scheme, Inc., becomes Sig Nature as the form fills in, and a button copies the HTML.'
  },
  plex: {
    src: plex,
    width: 1600,
    height: 1000,
    clip: plexClip,
    alt: 'Organizr in the colors of Plex, with a rail of apps on the left and rows of open movies by the Blender Studio. One of them, Spring, opens with its details.'
  },
  kompromat: {
    src: kompromat,
    width: 1600,
    height: 900,
    clip: kompromatClip,
    alt: 'Visuals from the Kompromat set. The gb logo on a red band stays still, while a neon city, colored cubes, bubbles, dots, sparks, and streaks of light pass behind it.'
  },
  arthroscopy: {
    src: arthroscopy,
    width: 1600,
    height: 900,
    clip: arthroscopyClip,
    alt: 'Visuals from the Arthroscopy set. The gb logo on a red band stays still, while circuits, squares, mint fragments, purple waves, tiles of light, and white shapes pass behind it.'
  },
  graduation: {
    src: graduation,
    width: 1920,
    height: 1080,
    alt: 'A University of Colorado Boulder slide for Grant Michael Burry, Bachelor of Science, Computer Science. His message is “Buy Bitcoin”, next to a stock photo of an older man at a laptop giving a thumbs up through a pained smile.'
  }
} satisfies Record<string, Shot>

export type ShotName = keyof typeof SHOTS
