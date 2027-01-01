import { SITE } from '@/content/site'

import { Ink } from './lit'

export function Headline({ className }: { className: string }) {
  return (
    <p className={`display relative z-10 max-w-[17ch] ${className}`}>
      <Ink>{SITE.description}</Ink>
    </p>
  )
}
