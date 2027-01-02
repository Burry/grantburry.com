import type { Child } from '@workspace/html'

interface Props {
  name: string
  back: Child
  children: Child
}

/** A card with something on its back. Its button covers it, so a tap anywhere turns it. */
export const TwoSided = ({ name, back, children }: Props) => (
  <div class="two-sided">
    <button
      type="button"
      aria-label={`Turn over ${name}`}
      aria-pressed="false"
      class="absolute inset-0 z-1 noscript:hidden"
    />
    <div class="sides">
      <div class="front">{children}</div>
      <div class="back">{back}</div>
    </div>
  </div>
)
