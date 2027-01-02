/** Every `data-` attribute that scripts read or write by name. */
interface DOMStringMap {
  // On the root, for the styles and for other islands.
  motion?: 'on' | 'off'
  intro?: 'pending' | 'done'
  gpu?: string
  docked?: string
  terminal?: string
  covered?: string
  reach?: string
  rail?: string
  barBelow?: string
  zoomed?: string

  // In the markup.
  block?: string
  clip?: string
  clipNarrow?: string
  letter?: string
  place?: string
  seat?: string
  turn?: string

  // On parts of the page that an island drives.
  away?: string
  digit?: string
  drawn?: string
  gone?: string
  moving?: string
  rolled?: string
  strip?: string
  waiting?: string
}
