# The site in Blood

An experiment: the whole site in [Blood](https://blood-lang.org) 0.0.30 with
[blood-web](https://github.com/anomalyco/blood-web), to compare it with
`apps/web`. The result was to stay with TypeScript.

## What is where

| Path                        | What is there                                              |
| --------------------------- | ---------------------------------------------------------- |
| `content`, `ui`, `site`     | The copy, the views and the program that writes the pages. |
| `pile`, `wordmark`, `scene` | The physics, the letters and the numbers of the 3D scene.  |
| `page`                      | Five islands in one WebAssembly module.                    |
| `web`                       | What stays in TypeScript, and the bridge to the islands.   |
| `plain`                     | The same page with the same islands in plain TypeScript.   |
| `bench`                     | The physics on their own.                                  |

Tailwind, the shaders, the terminal, NumberFlow, the videos and the workarounds
for Safari stayed as they are, because Blood has nothing that replaces them.

```bash
bun build.ts        # needs Blood 0.0.30 and Clang 16 or later
bun plain/build.ts  # after that
blood test pile     # also wordmark, scene, page
```

## Results

All three serve the same text and the same layout. Compressed with Brotli, on a
machine with four cores, without a real GPU. Medians of three to seven runs.

|                                            |  React |  Blood | Plain TypeScript |
| ------------------------------------------ | -----: | -----: | ---------------: |
| Code for a first visit, without terminal   | 305 kB | 276 kB |           144 kB |
| Of that, scripts and WebAssembly           | 227 kB | 196 kB |            64 kB |
| Running scripts during load, slow CPU      | 684 ms | 342 ms |           216 ms |
| JavaScript heap                            | 5.2 MB | 1.8 MB |           1.5 MB |
| Memory of the page's process               | 154 MB | 159 MB |           153 MB |
| Lighthouse performance, phone              |     91 |     92 |               98 |
| Handling a click on a block, slow CPU      |  32 ms |  14 ms |             9 ms |
| Scripts while the pile falls, slow CPU     | 741 ms | 661 ms |           709 ms |
| A whole drop, physics only                 |  16 ms |  10 ms |            16 ms |
| The first of those, before it is optimized |  45 ms |  15 ms |            45 ms |
| Clean build                                |  1.7 s |   17 s |                – |
| From a changed sentence to the new page    | 0.44 s |  2.7 s |                – |
| Lines that differ between React and Blood  | ~5,100 | ~5,000 |                – |
