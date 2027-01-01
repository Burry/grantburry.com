# AGENTS.md

Guidance for coding agents working on **grantburry.com**, Grant Burry's personal site.

## Stack

- **Bun 1.5** is the package manager, runtime, test runner, type checker, linter and formatter. There is no `tsc`, ESLint, oxlint or Prettier.
- **Vite 8** builds a static site. `apps/web/build/prerender.ts` renders each page to HTML with React, in the dev server as well as the build.
- **React 19**, **Tailwind CSS 4**, **shadcn/ui** tokens and **UI SDK** (`@ui-sdk/react`) components.
- **vgpu** draws the 3D scene with WebGPU. Shaders are WGSL modules imported as `.wgsl` files.
- **TypeScript 7.1** provides editor types. `bun check` does the checking.

## Commands

```bash
bun install
bun dev                # http://localhost:3000
bun run build          # static files in apps/web/dist
bun run preview        # serve the build
bun run verify         # types, lint, format and tests in parallel
bun check              # types only
bun lint --type-aware  # lint only, add --fix to fix
bun fmt                # format in place
bun test               # tests only
```

Never name a package script `check`, `lint`, `fmt` or `compile`. It would shadow Bun's built-in command.

Run `bun run verify` and `bun run build` before pushing.

## Layout

| Path                          | What is there                                                                     |
| ----------------------------- | --------------------------------------------------------------------------------- |
| `apps/web/src/content/`       | All copy, links and the PGP key. Change words here first.                         |
| `apps/web/src/wordmark/`      | The letters and the timeline that grows gb into grant burry. Plain geometry.      |
| `apps/web/src/scene/scene.ts` | Turns a `View` (numbers only) into a frame. Knows nothing about the DOM.          |
| `apps/web/src/scene/mount.ts` | Connects the scene to the page: scroll, pointer, settings, HDR, adaptive density. |
| `apps/web/src/scene/slabs.ts` | Describes the armour panels and packs them for the GPU.                           |
| `apps/web/src/scene/shaders/` | `grid` (corridor and ribbons), `backdrop`, `armor`, `present`, shared `stage`.    |
| `apps/web/src/shell/`         | The terminal. `commands.ts` is pure and returns effects for `terminal.tsx`.       |
| `apps/web/worker/sw.ts`       | The service worker, in its own TypeScript project.                                |
| `packages/ui/src/styles/`     | Theme tokens and shared utilities.                                                |
| `packages/ui/scripts/`        | `hdr-swatches.ts` writes the HDR images. Run it after changing a brightness.      |

## Design rules

- Dark only. Black is `#000`, white is `#fff`, and the one accent is pure red, `#f00`. Text on red is black, which is the only choice with enough contrast.
- The look is Tron Legacy and Ares: satin black armour, inset light strips, red seams, polished black panels, light ribbons. No glass, no haze, no falling glyphs.
- Square corners, hairline borders, large tight headlines.
- Keep jokes to the copy that already has them.

## How the scene and the page fit together

- The page works without the scene. It is real HTML, and the flat SVG wordmark plays the same intro from `expand()`.
- When the scene starts, it sets `data-gpu="on"` on `<html>`. The `gpu:` Tailwind variant then hides the flat artwork it replaces.
- `data-slab="white|red|row|disc"` puts an armour panel under an element. White and red elements keep their CSS face, so their colour and text never depend on the GPU.
- `data-quiet` dims the grid behind copy. At most four visible elements get it, in document order.
- Only hardware adapters start the scene. Add `?software` to the URL to force a software one, which draws about a frame a second.

## HDR

- The canvas is `rgba16float` with extended tone mapping when the display allows it. `View.peak` is the brightest output, where 1 is SDR white.
- CSS cannot name a colour brighter than white, so `hdr-white` and `hdr-red` use PQ images behind a `dynamic-range: high` query.
- Keep SDR white at exactly 255. A test checks it.

## Accessibility

- All motion stops with the Motion control, the `motion off` command or reduced motion settings. Nothing may flash more than three times a second.
- The wordmark is decoration. The real name is in the `h1`.
- Every control is a UI SDK part with a unique name, so agents can use the page. A test lists them.

## Tests

- `apps/web/test/setup.ts` fills the gaps in happy-dom and loads WGSL. `bunfig.toml` turns both on.
- `scene.test.ts` renders real frames. It needs a Vulkan driver, such as `mesa-vulkan-drivers`, and skips itself outside CI when there is none.
- To see the scene in headless Chromium, pass `--enable-unsafe-webgpu --enable-features=Vulkan --use-angle=swiftshader --use-vulkan=swiftshader --use-webgpu-adapter=swiftshader --disable-vulkan-surface --ignore-gpu-blocklist` and open `/?software`.

## WGSL

- Imported modules may export functions, structs and constants, but not bindings.
- `from` and `cast` are reserved words. Flat varyings need `@interpolate(flat, either)`.
- Vertex shaders cannot read storage buffers in compatibility mode, so slabs live in a uniform buffer. `MAX_SLABS` and `SLAB_FLOATS` must match `armor.wgsl`.

## Skills

Vendor skills are in `.agents/skills`, and `skills-lock.json` pins them. Read `vgpu` before touching shaders and `ui-sdk` or `shadcn` before adding components. Update them with `bunx skills update`.

## Deploying

Vercel builds `main`. `vercel.json` pins Bun, because the build image ships an older one. Change it together with `packageManager` in `package.json`.
