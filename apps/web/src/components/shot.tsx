import type { Shot as ShotProps } from '@/content/shots'

/** A screenshot in the site's own black and white, until its link is hovered. */
export function Shot({
  shot,
  className
}: {
  shot: ShotProps
  className?: string
}) {
  const { src, width, height, alt, narrow } = shot
  return (
    <picture>
      {narrow && (
        <source
          media="(width < 48rem)"
          srcSet={narrow.src}
          width={narrow.width}
          height={narrow.height}
        />
      )}
      <img
        src={src}
        width={width}
        height={height}
        alt={alt}
        loading="lazy"
        decoding="async"
        className={`h-auto w-full brightness-90 contrast-110 grayscale transition-[filter] duration-300 group-hover:filter-none group-focus-visible:filter-none ${className ?? ''}`}
      />
    </picture>
  )
}
