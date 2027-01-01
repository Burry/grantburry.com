import { useEffect, useRef, useState, useSyncExternalStore } from 'react'

import type { Shot as ShotProps } from '@/content/shots'
import { useSettings } from '@/lib/settings'

import { Shot } from './shot'

const PHONE = '(width < 48rem)'

function onPhoneChange(listener: () => void) {
  const query = matchMedia(PHONE)
  query.addEventListener('change', listener)
  return () => query.removeEventListener('change', listener)
}

/**
 * A screenshot that comes alive while it is on screen. The recording sits on
 * top of the picture, so nothing moves or goes missing when motion is off.
 */
export function Demo({ shot }: { shot: ShotProps }) {
  const { motion } = useSettings()
  const phone = useSyncExternalStore(
    onPhoneChange,
    () => matchMedia(PHONE).matches,
    () => false
  )
  const [seen, setSeen] = useState(false)
  const frame = useRef<HTMLDivElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const clip = (phone && shot.narrow?.clip) || shot.clip

  useEffect(() => {
    if (!motion || !frame.current) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return video.current?.pause()
        setSeen(true)
        // Browsers may refuse, to save power. The picture stays either way.
        video.current?.play().catch(() => {})
      },
      { threshold: 0.25 }
    )
    observer.observe(frame.current)
    return () => observer.disconnect()
  }, [motion])

  return (
    <div ref={frame} className="relative">
      <Shot shot={shot} />
      {motion && seen && (
        <video
          key={clip}
          ref={video}
          src={clip}
          aria-hidden="true"
          tabIndex={-1}
          autoPlay
          muted
          loop
          playsInline
          disablePictureInPicture
          className="absolute inset-0 size-full"
        />
      )}
    </div>
  )
}
