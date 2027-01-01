import { Dock } from '@/components/dock'
import { Ink } from '@/components/lit'
import { Logo } from '@/components/logo'

export const NotFound = () => (
  <>
    <main class="opening flex min-h-[calc(100svh-3.5rem)] flex-col justify-between">
      <a href="/" data-logo aria-label="Home" class="w-28 md:w-40">
        <Logo />
      </a>
      <div class="lg:pl-56">
        <h1 class="display relative z-10 text-[clamp(3rem,1.6rem+5.6vw,7rem)]">
          <Ink>This page isn’t a thing.</Ink>
        </h1>
        <p class="scrim mt-10 max-w-[52ch] text-base/relaxed text-pretty md:text-lg/relaxed">
          You clicked on a bad link or fat-fingered your keyboard. Please
          consider the life choices that brought you here and then don’t do them
          again.
        </p>
      </div>
    </main>
    <Dock home="/" />
  </>
)
