import { PGP_FILE, PGP_FINGERPRINT, PGP_KEY } from '@/content/pgp-key'

import { Ink } from './lit'
import { Section } from './section'

const ACTION =
  'font-heading flex h-20 grow items-center justify-center px-3 text-xl whitespace-nowrap font-semibold tracking-tight transition-colors duration-150'

/** As wide as its card. Next to the key, it is also what makes the card that high. */
const Fingerprint = () => (
  <div class="@container bg-black/85 p-(--pad)">
    <p class="label text-sm trim">Fingerprint</p>
    <p class="mt-5 grid w-fit grid-cols-5 gap-x-[0.6em] gap-y-[0.55em] display text-[calc(100cqw/15)] tracking-normal split:mt-(--pad) split:grid-cols-2 split:text-[calc(100cqw/5.6)]">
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
    <div class="grid border split:grid-cols-[1fr_1.15fr]">
      <Fingerprint />
      <div class="@container flex flex-col border-t bg-black/85 split:border-t-0 split:border-l">
        <pre
          role="region"
          tabindex={0}
          aria-label="PGP public key"
          class="h-96 grow overflow-auto p-(--pad) font-mono text-[clamp(0.45rem,calc((100cqw-2*var(--pad))/39.5),0.9rem)] leading-relaxed text-[#ccc] split:h-0"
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
