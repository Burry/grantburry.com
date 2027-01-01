import NumberFlow, { type NumberFlowElement } from '@number-flow/react'
import { useEffect, useMemo, useRef, useState } from 'react'

import { watchSight } from '@/lib/sight'

/** Lets `hdr-ink` reach the digits, which live in a shadow tree. */
const INK = `
  .digit__num, .symbol__value {
    background-image: var(--ink-image, none);
    background-clip: text;
    color: var(--ink-color, inherit);
  }
`
let ink: CSSStyleSheet | undefined

/**
 * A number that rolls up from zero as it comes into view, and back down as it
 * leaves. It has as many digits either way, so nothing around it moves.
 */
function Digits({ text }: { text: string }) {
  const [visible, setVisible] = useState(true)
  const flow = useRef<NumberFlowElement>(null)
  const format = useMemo(() => {
    const [whole = '', fraction = ''] = text.split('.')
    return {
      minimumIntegerDigits: whole.replaceAll(',', '').length,
      minimumFractionDigits: fraction.length,
      useGrouping: whole.includes(',')
    }
  }, [text])

  useEffect(() => {
    const element = flow.current
    if (!element) return
    if (element.shadowRoot) {
      if (!ink) {
        ink = new CSSStyleSheet()
        ink.replaceSync(INK)
      }
      element.shadowRoot.adoptedStyleSheets = [ink]
    }
    return watchSight(element, setVisible)
  }, [])

  return (
    <NumberFlow
      ref={flow}
      value={visible ? Number(text.replaceAll(',', '')) : 0}
      locales="en-US"
      format={format}
      // The Motion setting decides, and it starts from that preference.
      respectMotionPreference={false}
      className="numeral"
    />
  )
}

interface RollingProps {
  text: string
  parts: readonly string[]
}

/** The word as it is for screen readers, and the one that moves for others. */
export default function Rolling({ text, parts }: RollingProps) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {parts.map((part, index) =>
          index % 2 ? <Digits key={index} text={part} /> : part
        )}
      </span>
    </>
  )
}
