const canvas = 'opacity-0 transition-opacity duration-300 gpu:opacity-100'

/** What the GPU draws on, for `islands/scene.ts`. */
export const Scene = () => (
  <div data-scene aria-hidden="true" class="print:hidden forced-colors:hidden">
    <div class="corridor-page">
      <div class="corridor">
        <canvas data-grid class={canvas} />
      </div>
    </div>
    <div class="pointer-events-none absolute inset-0 -z-10 overflow-clip">
      <canvas data-letters class={[canvas, 'absolute w-full']} />
    </div>
  </div>
)
