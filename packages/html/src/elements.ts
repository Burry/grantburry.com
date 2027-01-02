import type { Child } from './html'

/** Joined with spaces, without the parts that are off. */
export type ClassList = string | false | undefined | readonly ClassList[]

/** Names and values as they are in CSS, custom properties included. */
export type Style = Readonly<Record<string, string | number>>

export interface Attributes {
  children?: Child
  class?: ClassList | undefined
  hidden?: boolean | 'until-found' | undefined
  id?: string | undefined
  popover?: 'auto' | undefined
  role?: string | undefined
  style?: Style | undefined
  tabindex?: number | undefined
  title?: string | undefined
}

interface Anchor extends Attributes {
  download?: string | undefined
  href: string
  rel?: string | undefined
  target?: '_blank' | undefined
}

interface Button extends Attributes {
  popovertarget?: string | undefined
  type: 'button'
}

interface Source extends Attributes {
  height: number
  media: string
  srcset: string
  width: number
}

interface Image extends Attributes {
  alt: string
  decoding?: 'async' | undefined
  height: number
  loading?: 'lazy' | undefined
  src: string
  width: number
}

interface Video extends Attributes {
  autoplay: true
  disablepictureinpicture: true
  loop: true
  muted: true
  playsinline: true
}

interface Graphic extends Attributes {
  d?: string | undefined
  fill?: string | undefined
  height?: number | undefined
  href?: string | undefined
  mask?: string | undefined
  points?: string | undefined
  preserveAspectRatio?: string | undefined
  stroke?: string | undefined
  transform?: string | undefined
  viewBox?: string | undefined
  width?: number | undefined
  x?: number | undefined
  y?: number | undefined
}

interface Meta {
  content: string
  name?: string | undefined
  property?: string | undefined
}

/**
 * What the pages may be made of. TypeScript refuses other elements and other
 * attributes, event handlers included, except for names with a hyphen.
 */
export interface Elements {
  a: Anchor
  article: Attributes
  button: Button
  canvas: Attributes
  code: Attributes
  dd: Attributes
  div: Attributes
  dl: Attributes
  dt: Attributes
  footer: Attributes
  h1: Attributes
  h2: Attributes
  h3: Attributes
  header: Attributes
  img: Image
  li: Attributes
  link: { href: string; rel: string }
  main: Attributes
  meta: Meta
  nav: Attributes
  p: Attributes
  picture: Attributes
  pre: Attributes
  script: { children: Child; type: 'application/ld+json' }
  section: Attributes
  source: Source
  span: Attributes
  template: Attributes
  title: Attributes
  ul: Attributes
  video: Video
  wbr: Attributes

  g: Graphic
  image: Graphic
  mask: Graphic
  path: Graphic
  polygon: Graphic
  svg: Graphic
  use: Graphic
}
