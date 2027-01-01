import { getSettings, onSettings } from '@/lib/settings'

/** Lays recordings over their pictures while they are on screen. */
export function playDemos() {
  const phone = matchMedia('(width < 34rem)')
  const frames = document.querySelectorAll<HTMLElement>('[data-clip]')

  const clipOf = ({ dataset }: HTMLElement) =>
    (phone.matches && dataset.clipNarrow) || dataset.clip || ''

  function film(frame: HTMLElement) {
    const video = document.createElement('video')
    Object.assign(video, {
      autoplay: true,
      muted: true,
      loop: true,
      playsInline: true,
      disablePictureInPicture: true,
      tabIndex: -1,
      className: 'absolute inset-0 size-full',
      src: clipOf(frame)
    })
    video.setAttribute('aria-hidden', 'true')
    frame.append(video)
    return video
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        const frame = target as HTMLElement
        const video = frame.querySelector('video')
        if (!isIntersecting) video?.pause()
        // Browsers may refuse, to save power. The picture stays either way.
        else void (video ?? film(frame)).play().catch(() => {})
      }
    },
    { threshold: 0.25 }
  )

  const update = () => {
    observer.disconnect()
    for (const frame of frames) {
      if (getSettings().motion) observer.observe(frame)
      else frame.querySelector('video')?.remove()
    }
  }
  update()
  onSettings(update)
  phone.addEventListener('change', () => {
    for (const frame of frames) {
      const video = frame.querySelector('video')
      if (video) video.src = clipOf(frame)
    }
  })
}
