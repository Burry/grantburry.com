import { Button } from '@ui-sdk/react/button'
import { useState } from 'react'

import { PGP_FINGERPRINT, PGP_KEY } from '@/content/pgp-key'
import { emit } from '@/lib/signals'

import { Ink } from './lit'
import { Section } from './parts'

const action =
  'flex h-20 grow items-center justify-center px-6 font-heading text-xl font-semibold tracking-tight transition-colors duration-150'

export function PublicKey() {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle')

  async function copy() {
    try {
      await navigator.clipboard.writeText(PGP_KEY)
      setStatus('copied')
      emit('pulse', { color: 'white' })
    } catch {
      setStatus('failed')
      emit('pulse', { color: 'red' })
    }
    setTimeout(() => setStatus('idle'), 2500)
  }

  return (
    <Section id="key" title="PGP key">
      <div className="grid border lg:grid-cols-[1fr_1.15fr]">
        <div className="flex flex-col justify-between gap-24 bg-black/85 p-6 pt-14 md:p-10 md:pt-20">
          <p className="display max-w-[20ch] text-3xl md:text-4xl">
            <Ink>
              I don’t need this but it really completes the hacker aesthetic
            </Ink>
          </p>
          <div>
            <p className="text-muted-foreground text-sm">Fingerprint</p>
            <p className="display mt-4 grid w-fit grid-cols-5 gap-x-[0.6em] gap-y-2 text-[clamp(1.1rem,0.45rem+3vw,2.25rem)] tracking-normal lg:text-[clamp(1.1rem,0.2rem+1.5vw,2.25rem)]">
              {PGP_FINGERPRINT.match(/.{4}/g)?.map((group, index) => (
                <span key={group + index}>
                  <Ink>{group}</Ink>{' '}
                </span>
              ))}
            </p>
          </div>
        </div>
        <div className="@container flex flex-col border-t bg-black/85 lg:border-t-0 lg:border-l">
          <pre
            tabIndex={0}
            aria-label="PGP public key"
            className="h-96 grow overflow-auto p-6 font-mono text-[clamp(0.45rem,calc((100cqw-3rem)/39.5),0.9rem)] leading-relaxed text-[#ccc] md:p-10 md:text-[clamp(0.45rem,calc((100cqw-5rem)/39.5),0.9rem)] lg:h-0"
          >
            {PGP_KEY.trim()}
          </pre>
          <div className="flex flex-col sm:flex-row">
            <Button
              onClick={copy}
              className={`${action} not-hover:hdr-white hover:bg-primary bg-white text-black`}
            >
              {
                { idle: 'Copy key', copied: 'Copied', failed: 'Copy failed' }[
                  status
                ]
              }
            </Button>
            <a
              href="/key.asc"
              download="grantburry.asc"
              className={`${action} border-t hover:bg-white hover:text-black sm:border-l`}
            >
              Download key.asc
            </a>
          </div>
          <p role="status" className="sr-only">
            {status === 'copied' && 'Key copied'}
            {status === 'failed' && 'The browser refused clipboard access'}
          </p>
        </div>
      </div>
    </Section>
  )
}
