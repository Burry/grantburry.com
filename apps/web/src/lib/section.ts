import { useEffect, useState } from 'react'

/** How far down the screen a section has to start to be the current one. */
const LINE = 0.4

/** The id of the section that someone is reading, or the one they came past. */
export function useSection(ids: readonly string[]) {
  const [current, setCurrent] = useState<string>()

  useEffect(() => {
    const sections = ids.flatMap((id) => document.getElementById(id) ?? [])
    if (!sections.length) return
    const find = () => {
      const line = document.documentElement.clientHeight * LINE
      const passed = sections.filter(
        (section) => section.getBoundingClientRect().top <= line
      )
      setCurrent(passed.at(-1)?.id)
    }
    // It calls when the start of a section crosses the line, either way.
    const observer = new IntersectionObserver(find, {
      rootMargin: `0px 0px -${(1 - LINE) * 100}% 0px`
    })
    for (const section of sections) observer.observe(section)
    return () => observer.disconnect()
  }, [ids])

  return current
}
