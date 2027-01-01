import type { Shot as ShotProps } from '@/content/shots'

/** A screenshot, at its full width and in its own colours. */
export function Shot({ shot }: { shot: ShotProps }) {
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
        className="h-auto w-full"
      />
    </picture>
  )
}
