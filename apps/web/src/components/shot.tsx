import type { Shot as ShotProps } from '@/content/shots'
import { NARROW } from '@/lib/media'

/**
 * A screenshot in its own colours. A recording of it lies on top, and stays
 * empty until `islands/recording.ts` plays it.
 */
export function Shot({ shot }: { shot: ShotProps }) {
  const { src, width, height, alt, clip, narrow } = shot
  const picture = (
    <picture class="contents">
      {narrow && (
        <source
          media={NARROW}
          srcset={narrow.src}
          width={narrow.width}
          height={narrow.height}
          class="hidden"
        />
      )}
      <img
        src={src}
        width={width}
        height={height}
        alt={alt}
        loading="lazy"
        decoding="async"
        class="size-full object-cover"
      />
    </picture>
  )
  if (!clip) return picture
  return (
    <div class="relative grid">
      {picture}
      <video
        data-clip={clip}
        data-clip-narrow={narrow?.clip}
        aria-hidden="true"
        tabindex={-1}
        autoplay
        muted
        loop
        playsinline
        disablepictureinpicture
        class="absolute inset-0 size-full object-cover noscript:hidden"
      />
    </div>
  )
}
