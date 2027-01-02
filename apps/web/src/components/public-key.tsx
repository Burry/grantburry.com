import { PGP_FILE, PGP_FINGERPRINT, PGP_KEY } from '@/content/pgp-key'

import { Ink } from './lit'
import { Section } from './section'

const ACTION =
  'font-heading flex h-20 grow items-center justify-center px-6 text-xl font-semibold tracking-tight transition-colors duration-150'

const Fingerprint = () => (
  <div>
    <p class="text-sm text-muted-foreground trim">Fingerprint</p>
    <p class="mt-5 grid w-fit grid-cols-5 gap-x-[0.6em] gap-y-[0.55em] display text-[clamp(1.1rem,0.45rem+3vw,2.25rem)] tracking-normal lg:text-[clamp(1.1rem,0.2rem+1.5vw,2.25rem)]">
      {PGP_FINGERPRINT.match(/.{4}/gu)?.map((group) => (
        <span class="block trim">
          <Ink>{group}</Ink>{' '}
        </span>
      ))}
    </p>
  </div>
)

export const PublicKey = () => (
  <Section id="key" title="PGP key">
    <div class="grid border lg:grid-cols-[1fr_1.15fr]">
      <div class="flex flex-col gap-(--pad) bg-black/85 p-(--pad)">
        <p class="max-w-[20ch] display text-3xl trim md:text-4xl">
          <Ink>
            I don’t need this but it really completes the hacker aesthetic.
          </Ink>
        </p>
        <Fingerprint />
      </div>
      <div class="@container flex flex-col border-t bg-black/85 lg:border-t-0 lg:border-l">
        <pre
          role="region"
          tabindex={0}
          aria-label="PGP public key"
          class="h-96 grow overflow-auto p-(--pad) font-mono text-[clamp(0.45rem,calc((100cqw-2*var(--pad))/39.5),0.9rem)] leading-relaxed text-[#ccc] lg:h-0"
        >
          {PGP_KEY.trim()}
        </pre>
        <div class="flex flex-col sm:flex-row">
          <button
            type="button"
            data-copy
            class={[
              ACTION,
              'bg-white text-black not-hover:hdr-white hover:bg-primary'
            ]}
          >
            Copy key
          </button>
          <a
            href={`/${PGP_FILE}`}
            download={PGP_FILE}
            class={[
              ACTION,
              'border-t hover:bg-white hover:text-black sm:border-l'
            ]}
          >
            Download {PGP_FILE}
          </a>
        </div>
        <p role="status" class="sr-only" />
      </div>
    </div>
  </Section>
)
