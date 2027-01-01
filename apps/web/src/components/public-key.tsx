import { Button } from '@ui-sdk/react/button'
import { useState } from 'react'

import { PGP_FINGERPRINT, PGP_KEY } from '@/content/pgp-key'
import { emit } from '@/lib/signals'

import { Section } from './parts'

const action =
  'flex h-20 grow items-center justify-center px-6 text-xl font-medium'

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
        <div className="flex flex-col justify-between gap-14 p-6 md:p-10">
          <p
            data-quiet
            className="max-w-[24ch] text-2xl/snug text-balance md:text-3xl/snug"
          >
            I have no real use for a PGP key, but they look cool.
          </p>
          <div
            aria-hidden="true"
            data-slab="disc"
            className="gpu:border-transparent gpu:shadow-none mx-auto aspect-square w-full max-w-96 rounded-full border-[1.5rem] border-white shadow-[inset_0_0_0_0.5rem_#000,inset_0_0_0_0.75rem_#f00]"
          />
          <div data-quiet>
            <p className="text-muted-foreground font-mono text-sm">
              Fingerprint
            </p>
            <p className="mt-2 font-mono text-base break-words">
              {PGP_FINGERPRINT.match(/.{4}/g)?.join(' ')}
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
              data-slab="white"
              className={`${action} bg-white text-black`}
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
              data-slab="row"
              className={`${action} hover:text-primary border-t sm:border-l`}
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
