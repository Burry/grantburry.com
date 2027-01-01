import { type ComponentProps, useEffect, useRef } from 'react'

import { External } from './parts'

const SIDES = ['top', 'bottom', 'left', 'right'] as const

/**
 * A group of light blocks that share the scene's vanishing point. Scrolling
 * only changes their vertical angle, and CSS does that. Where they sit
 * across the page changes with the layout, so it is measured here.
 */
export function Slabs(props: ComponentProps<'div'>) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const group = ref.current
    if (!group) return
    const measure = () => {
      for (const slab of group.querySelectorAll<HTMLElement>('.slab')) {
        const box = slab.getBoundingClientRect()
        const { style } = slab
        const middle = document.documentElement.clientWidth / 2
        style.setProperty('--x', `${middle - box.left}px`)
        // The corridor is as tall as 100vh, whatever Safari's controls do.
        style.setProperty('--y', `calc(50vh - ${box.top + scrollY}px)`)
        style.setProperty('--width', `${box.width}px`)
      }
      group.dataset.slabs = 'ready'
    }
    const observer = new ResizeObserver(measure)
    observer.observe(document.documentElement)
    observer.observe(group)
    return () => observer.disconnect()
  }, [])

  return <div ref={ref} data-slabs="" {...props} />
}

export function Slab({ children, className, ...props }: ComponentProps<'a'>) {
  return (
    <External {...props} className="slab">
      <span
        className={`slab-face font-heading flex h-full items-center justify-between gap-6 px-6 text-2xl font-semibold tracking-tight text-black ${className ?? ''}`}
      >
        {children}
      </span>
      {SIDES.map((side) => (
        <span key={side} aria-hidden="true" data-side={side} />
      ))}
    </External>
  )
}
