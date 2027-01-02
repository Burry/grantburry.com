# AGENTS.md

Guidance for coding agents working on **grantburry.com**, Grant Burry's personal site.

## Stack

- **Bun 1.5** is the package manager, runtime, test runner, type checker, linter and formatter. There is no `tsc`, ESLint, oxlint or Prettier. The docs of the installed version are in `node_modules/.bun/bun-types@*/node_modules/bun-types/docs`.
- **Vite 8** builds a static site, and `apps/web/build/prerender.ts` turns each page into HTML. We tried Astro and Bun's own bundler with the same page. Astro is the better choice once there are several pages or Markdown content. Until then, it would only add packages and templates that `bun lint` can't read.
- Pages are **JSX without a framework**. `packages/html` turns it into a string while building, and none of it reaches the browser.
- Behaviour is **plain TypeScript**, in small islands that take over elements of the finished page.
- **Tailwind CSS 4** for the styles, with the tokens in `packages/ui`.
- **vgpu** draws the 3D scene with WebGPU. Shaders are WGSL modules imported as `.wgsl` files.
- **wterm** and **just-bash** are the terminal and the shell in it. They load when they are needed.
- **Serwist** is the service worker, with its adapters for Vite and the page.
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
bun run --cwd apps/web open-graph  # retake the OpenGraph picture
bun run --cwd apps/web icons       # draw the icons again
bun run --cwd apps/web land        # work out the land on the globe again
```

Never name a package script `check`, `lint`, `fmt` or `compile`. It would shadow Bun's built-in command.

Run `bun run verify` and `bun run build` before pushing.

## Code

- The compiler and the linter are as strict as they usefully go. `bunfig.toml` turns every category on, and says why some rules are off. An exception in the code needs its reason as well: `// oxlint-disable-next-line unicorn/some-rule -- Why.`
- Let types be inferred. Write one where it says something that the code doesn't, and never use `any` or a cast that a check can replace.
- A file has one job and stays under 300 lines. Comments are short, and only say why.
- It has to work from Safari 16.4, Chrome 111 and Firefox 128, which is what Tailwind needs. Whatever is newer gets a fallback that leaves the page complete.
- New packages and updates have to be three days old, which `bunfig.toml` sees to.

## Layout

| Path                   | What is there                                                               |
| ---------------------- | --------------------------------------------------------------------------- |
| `packages/html/`       | The JSX runtime, and the attributes it accepts.                             |
| `packages/ui/`         | Theme tokens, shared utilities and the HDR swatches.                        |
| `apps/web/build/`      | The Vite plugins that write the pages and the service worker.               |
| `apps/web/scripts/`    | The picture for link previews, the icons, and the land on the globe.        |
| `apps/web/worker/`     | The service worker, in its own TypeScript project.                          |
| `apps/web/src/content` | All copy, links, logos, the stack and the PGP key. Change words here first. |
| `…/src/pages/`         | The pages, their `<head>`, and files such as `robots.txt`. Only for Node.   |
| `…/src/components/`    | The markup of each part. Only for the build, so no events and no state.     |
| `…/src/islands/`       | The behaviour of each part. `index.ts` lists them.                          |
| `…/src/lib/`           | What the islands share: motion, signals, loading, loops, the GPU, Safari.   |
| `…/src/styles/`        | One file for each part that needs more than utilities.                      |
| `…/src/wordmark/`      | The letters and the timeline that grows gb into grant burry.                |
| `…/src/scene/`         | The WebGPU scene. See “The scene and the page” below.                       |
| `…/src/pile/`          | The physics of the stack. See “The stack” below.                            |
| `…/src/globe/`         | The globe in Places. See “The globe” below.                                 |
| `…/src/shell/`         | The terminal. See “The terminal” below.                                     |

## Islands

- An island is a function of an element and an `AbortSignal`. Pass the signal to every listener, and use `observe` and `onEnd` for the rest, so that stopping leaves nothing behind. Hot reloads and `rm -rf /` count on it.
- The page is complete without any of them. What only shows without scripts uses the `noscript` variant, which looks for the `data-motion` that `index.html` sets, because older browsers don't know the media query for it. Put what a control looks like in the markup, and let the island change attributes such as `aria-expanded` and `hidden`, which the styles follow. Never build markup in an island.
- Find elements with `need`, which says what is missing. One island that fails doesn't take the others with it.
- Islands don't know each other. They share the Motion setting in `lib/motion.ts` and the events in `lib/signals.ts`. What costs time to start waits for `whenNear`.
- What is large loads with `import()`, inside `load` from `lib/load.ts`. It tries again by itself, also when the connection is back. Every deployment drops the files of the last one, so a page that was open at the time asks for files that are gone. `load` notices, gets the new page once per version, and opens the terminal again if it was open.
- `lib/data.d.ts` lists every `data-` attribute that scripts read or write by name. Add new ones there.
- To add one, write it in `islands/`, add its selector to `index.ts` and test it in `islands.test.ts`.

## Design rules

- Dark only. Black is `#000`, white is `#fff`, and the one accent is pure red, `#f00`. Text on red is black, which is the only choice with enough contrast.
- The theme is Tron, without copying its props. That means a dark polished grid, lines of light, and solid white or red faces that light their own sides. No glass, no haze, no identity discs, no black bevels around lit faces.
- Chakra Petch for headings and controls, and Geist for running text. Geist Mono is for labels, the navigation, addresses, names on the globe, the PGP key and the terminal.
- Square corners, hairline borders, large tight headlines.
- Write in full, flowing sentences, and end each with a full stop. Don't give Grant a job title. Keep jokes to a few places.
- Everything in a card keeps `--pad` from its edges, on all four sides. `trim` cuts text down to its letters, so that the space above a line is the space you asked for. `--between` is the space from one section to the next.
- Small text is either a `label` or `prose`. Dates, captions and handles are labels, in a darker grey and a medium weight. Whatever describes something is prose, in a lighter grey. Controls are `quiet`. The sentences that matter most are white.
- The title of a section stands on the top edge of its first card. `section-title` sees to that, also where a title breaks into two lines.
- Don't state where Grant lives.
- Screenshots go through `Shot` and keep their own colours. Only use public screens, with no customer data. Eva is the one internal tool, and its recording uses a demo listing.
- Recordings are a silent loop over the picture of a `Shot`, with one wide and one narrow cut. The DJ sets, Eva and the side quests only have a wide one, apart from the money printer. They all play by themselves, without sound or controls. Keep them under 45 seconds and 4 MB, at 60 frames a second. Cut out waiting, but never speed up a transition, because that is what makes a recording look choppy. Remove addresses, payment details, notifications and the names of coworkers first. Never submit a form to record it.
- Pictures and recordings need at least two pixels for every CSS pixel at their largest, and three on phones. A wide one is up to 1440 CSS pixels wide on a laptop, and a narrow one about 390. Update `content/shots.ts` along with the files. BigSpring has less, because its recording has no more.
- Private projects share one entry in the side quests. Don't name them.
- Every company in Work has one card. What came out of a job is in its `results`, and sits inside that card, next to the company on wide screens and below it on others. All of them start at the same height, with the words above the screens. The grids only start where there is room for two columns, because a phone takes seconds to lay out grids inside grids.
- `JOB` in `site.ts` is the only current job, and the rest sit under “Before that”. Me4U and Pallet have no links on purpose, apart from the number of Pallet's patent application, which is the `proof` of that job.
- A gag that takes up space stays folded until someone opens it, like the graduation slide.
- Side quests stay small. `PROJECTS` is newest first, and each has the year of its first real commit. The first two cards are bigger, so every row is full at one, two and three columns. Only link to what is public.
- Every side quest has a recording of the real thing with made-up data. Films and shows in it are open ones, such as those of the Blender Studio, and no score or review is made up for them. BRRR.money is private, so its front only shows the demo of its console, without names of markets or strategies.
- A card with a `back` turns over while a mouse is on it, and with each tap or key. `TwoSided` covers it with a button that stays flat, so the card never turns away from under the pointer. Without scripts, the back is below the front. Only the side that shows plays its recording. The back of BRRR.money is white, like the meme site it shows. Keep that recording's slider under 90, because the word flashes too often above that.
- Company logos are one colour and use `currentColor`. `CompanyLogo` gives each one its name as a label and title. The marks of tools, links and side quests are in `stack-marks.ts`, `link-marks.ts` and `project-marks.ts`, cropped to their edges and filled with the even-odd rule. Side quests get a glyph and never a wordmark, because their name is next to it. Their comments say where they are from.
- The trophies in `trophies.ts` are our own drawings. Never use the real seal of the Federal Reserve, which federal law protects. The one in the money printer meme is a drawing of ours as well, with a flag, a fan of bills and other words.
- Numbers in running text go through `Numbers`, which rolls them as they come into view. `Ink` and `Numbers` can wrap each other.
- The layouts of the cards go by the room that the cards have, not by the window, because the logo next to them takes some of it on wide screens. `pair`, `split`, `spread` and `wide` in `index.css` say where each one starts. Everything else uses Tailwind's breakpoints. The iPhone Duo's inner screen has no layouts of its own: 585 or 669 pixels upright get `pair`, and 867 or 951 on its side get `spread`.

## The scene and the page

- `scene.ts` turns a `View` (numbers only) into a frame. `lib/gpu.ts` has what the scene shares with the globe, and `display.ts` the canvases: their size, density and HDR. `mount.ts` connects both to the page, and `bars.ts` packs the blocks of the letters for the GPU.
- The page works without the scene. The flat SVG wordmark plays the same intro from `expand()`.
- When the scene starts, it sets `data-gpu` on `<html>`. The `gpu:` Tailwind variant then fades out the flat artwork it replaces. `data-intro` stays `pending` until the letters have grown, because the flat wordmark would show the whole name while it fades.
- There are two canvases. The corridor fills the viewport, and on iPhones a little more, and redraws every frame. The wordmark has its own small one with MSAA, and redraws only when it changes.
- The corridor holds on to the edge of the screen that stays where it is, because a browser's address bar moves the other one whenever the direction changes. That is the bottom, unless `barBelow` in `lib/viewport.ts` says that the bar is down there: on iPhones that stand upright, and on the outer screen of an iPhone Duo also on its side. The `bar-below` variant follows it. `.slab` and the trophies count their range from the same edge, and `scene/mount.ts` places the letters from the top of the corridor, which can be above the screen.
- Take sizes from layout (`clientWidth`, `clientHeight`), never from `innerWidth` or `innerHeight`. Those shrink when someone zooms in, which draws everything too large a second time.
- Browsers report the scroll position unevenly, above all Safari on a phone. Whatever moves with it inside a canvas goes through `createFollower`, or it stutters. That goes for the flight through the corridor as well as for the letters.
- Nothing that scrolls with the page is drawn by the GPU. The browser scrolls HTML on another thread, so a canvas would always trail it by a frame or more.
- The wordmark's canvas is part of the page, and the browser moves it along. Never place it from `scrollY`, which trails by a frame, and turns negative while Safari bounces.
- The hero button is CSS as well. `.slab` adds four sides in real perspective that recede to the scene's own vanishing point. `islands/perspective.ts` measures where it sits, `scene/mount.ts` passes on the sway of the camera, and a view timeline follows the scroll position. The trophies work the same way. Don't put a transform, filter or opacity on `.slab` itself, because its sides must stay behind every front in the group.
- `scrim` puts a soft shadow behind copy that sits straight on the grid. Use it on a block, not on inline text.
- Only hardware adapters start the scene. Add `?software` to the URL to force a software one, which draws a few frames a second.

### Edges of the screen

- The page can't be zoomed. iOS ignores the viewport tag that says so and zooms by itself, also on the next visit, so `holdZoom` in `lib/viewport.ts` takes it back to 100%. This costs five points in Lighthouse's accessibility score, and is there on purpose.
- Copy and controls stay inside `--gutter-left` and `--gutter-right`, which include the safe area insets. Only backgrounds may go past them.
- Safari on iOS lays its controls over the page, and on an iPhone Duo they take a strip down the side of the outer screen. The strip reports no inset, ignores `viewport-fit=cover` and cuts off anything fixed. It only shows a page that is wider than the viewport.
- So on iPhones and iPads, `lib/viewport.ts` measures how far the screen goes past the page and sets `data-reach`, and `data-rail` when there is a strip. The corridor then moves into the page, as wide as the screen, and is sticky. Everywhere else it is fixed. Don't place it with a scroll timeline, because the length of the page changes with Safari's controls, and the corridor would jump whenever someone changes direction.
- A page that is wider than the viewport can be pulled sideways, and `overflow-x: hidden` doesn't stop that on iOS. Only `touch-action` does, and Safari reads it from what is under the finger. Under the strip that is the corridor, so it takes touches there. Never set `scrollX` while someone scrolls, because that fights with the finger.
- Nothing in the flow of the page may depend on what changes while Safari's bar moves, or the page is laid out again at every change of direction. That rules out `dvh`, and `env(safe-area-inset-bottom)` outside of the box with the navigation. Use `svh` for what has to fit and `lvh` for what has to cover.
- Scrolling stays with the page. In an element of its own, Safari's bar would never move, but also never shrink, and the strip down the side would show nothing of it.
- Safari moves its own controls a little before it moves what is fixed to them. Nothing may therefore be glued to an edge on a phone. The box with the navigation floats there, and the open terminal covers everything in black.
- Phones on their side are short, so the wordmark goes on one line there. `STACKED` in `letters.ts` and the `line` variant in `index.css` are opposites and must stay that way.
- iOS zooms in on fields with text under 16px. Fields may only be smaller for `pointer-fine`.
- There is no Safari here to test with. `viewport.test.ts` checks the sizes that WebKit published, and Chromium can pretend by overriding `CSS.supports` and `screen`. Look at a real device before changing any of this.

### Keeping it smooth

- On a phone, whatever the page does in a frame competes with scrolling. Move things with `transform` and `opacity`, which the compositor does alone. Animated custom properties restyle the page in every frame, which is why the numbers in `rolling.ts` don't use NumberFlow: in the side quests, it took WebKit three quarters of each frame.
- Safari goes through every layer in every frame, wherever on the page it is. `main` is a stacking context of its own, or else almost everything in it gets a layer for lying over the corridor. `islands/away.ts` drops the sides of trophies and slabs that are far from the screen.
- Nothing starts right at the edge of the screen. Recordings load half a screen ahead, once they have been near for a moment, and only play while they show.
- Ask the page for positions once per frame, and only for what shows.
- WebKitGTK is Safari's engine on Linux. Its remote inspector lists the layers, and times the style, layout and painting of each frame.

### Keeping edges smooth

- All canvases use the full device pixel ratio. The corridor draws fewer pixels when the GPU needs too long for a frame, but never fewer than two per CSS pixel on a display that has them.
- Judge that by the time the GPU takes, never by the time between frames. A phone that saves power only draws every other frame, and used to get a blurry corridor for it.
- Grid lines are box filtered by the size of a pixel, taken from screen derivatives. Cap a light at the brightest value the display can show before filtering it, or its edges turn jagged.
- The walls twist, so they need segments in both directions. Wide quads fold along their diagonals and make the lines zigzag.

## HDR

- It turns itself on wherever the display can show it. There is no control for it.
- The canvas is `rgba16float` with extended tone mapping when the display allows it. `View.peak` is the brightest output, where 1 is SDR white.
- CSS cannot name a colour brighter than white, so `hdr-white` and `hdr-red` use PQ images behind a `dynamic-range: high` query.
- Keep SDR white at exactly 255. A test checks it.
- `HDR_PEAK` in `packages/ui/src/lib/hdr.ts` sets the brightness of both the scene and the swatches, so they match. Run `hdr-swatches.ts` after changing it.
- Bright things make everything around them look dim, so the whole page shares the range. Headings, logos and icons go above white with `Ink` (text), `Lit` (SVG, with the same `viewBox`) or `hdr-outline` (section titles). Running text stays at white, and the corridor fades to SDR below the hero.
- `hdr-ink` and `hdr-outline` paint text with a clipped background, so they need a `<span>` of their own. Inside a `.group` they step aside on hover and while it is pressed, when the text turns black.
- Headless Chromium matches `dynamic-range: high` with `--force-color-profile=scrgb-linear`, which is enough to check layout. Its screenshots stop at white, so judge brightness on a real HDR display.

## The stack

- `STACK` lists the shelves from the top of the pile to the bottom. What everything else rests on comes last, and falls first.
- `world.ts` is the physics, with the blocks in `body.ts` and what pushes them in `impulses.ts`. `drop.ts` decides who falls when, `hand.ts` what a pointer does, `sides.ts` draws what is behind the blocks, and `mount.ts` connects them to the page. `islands/stack.ts` has the keys and the detail views.
- The blocks are buttons that the browser draws, so they stay sharp and accessible. Only their sides are on a canvas.
- The pile is as high as the globe, which `--stage` in `index.css` sets for both. Only small phones and phones on their side get a higher one, because a description needs the room.
- One `em` in `.pile` is one block, and `stack.css` makes it as large as it can be while everything still fits. `heightFor` in `pile.test.ts` repeats those numbers, so change both together.
- Everything is dumped through one opening as wide as the pile, and every other row is half a place to the side, which packs it tighter.
- `mount.ts` works out the end before anything falls, a few steps per frame, and draws each icon a quarter turn further where it needs one. That is why they all end up more or less upright.
- The bar below the pile has the hint, and the controls while a tool is open. Nothing else may cover the blocks.
- The same drop ends in the same pile in every browser, because the physics only use arithmetic that is exact. Don't use `Math.sin`, `Math.hypot` or the time of a frame there. The look ahead and the tests rely on it as well.
- `SEED` in `drop.ts` is one that fits at every width and lies still in under three seconds. It only holds for the constants in `drop.ts` and `impulses.ts`, and for the number of tools. `pile.test.ts` fails when something sticks out or takes too long, and then it is time to try other seeds. About two in five work.
- Every block can be picked up, dragged and thrown. It hangs from the point where someone holds it, and keeps its speed when they let go. A press that hardly moves opens the tool instead.
- A finger on a block doesn't scroll the page, and one beside the blocks does. A mouse that passes quickly takes blocks along, and a slow one changes nothing.
- The pile falls once. Picking a tool fades the rest, which stays exactly where it is, and the block flies to the `data-seat` in its description. The harnesses always come as a set, in a diagram.
- Motion off goes straight to the end of everything. Without scripts, the pile is a list of descriptions.

## The globe

- `content/places.ts` has every place, and `content/routes.ts` how often each route was flown. Only publish cities, airports and totals. Never add dates, flight numbers, addresses, companions or trips that are still to come, and don't mark where Grant lives now.
- Flighty has the totals in `PASSPORT` and the routes in `FLIGHTS`. Update both from a new export, without canceled and future flights. `CHILDHOOD` has routes from before, and `SURFACE` the trips by ship, car and train.
- Only places where Grant stayed get a pin. Layovers and diversions don't.
- `cells.ts` covers the earth in hexagons. `land.ts` has one bit for each of them, so run the `land` script after changing the cells or adding a place.
- `views.ts` says what each map shows, `motion.ts` how it moves, and `globe.ts` how it is drawn. Those three know nothing of the page, which `mount.ts` connects them to. `islands/places.ts` has the tabs, and loads the rest when it comes near.
- It shares `lib/gpu.ts` and some WGSL with the scene, and uses the same library. Globe.gl would add 474 KB for a second 3D engine.
- The names are HTML over the canvas. `labels.ts` keeps them off each other and off the towers. Places on the same tile share a pole, and what finds no room shows up from closer by.
- `hands.ts` turns fingers, mice and trackpads into turning, zooming and picking. The page doesn't scroll from the globe, so leave room around it for a thumb.
- `lookFrom` says how the earth looks from any distance, so zooming passes through the same views as the tabs.
- It only draws while something moves, and the ski map always does, because it snows.
- Every map has its names in a sentence for screen readers, which nobody else sees, because the globe has them. Without a GPU the stage goes away. Without scripts, all three are open and show the sentence.

## The terminal

- `islands/dock.ts` is the box in the corner, which is closed on every visit. ⌘K toggles it, Ctrl+K opens it, and the button or `exit` closes it. The first time, it runs `help` by itself.
- The terminal covers the whole screen on phones. `FULL` in `lib/media.ts` and the `full` variant in `index.css` say when, and must stay the same. The page behind it is then hidden and inert, and the scene stops drawing.
- iOS lays the keyboard over the page and may move the page as well. `avoidKeyboard` in `lib/viewport.ts` measures both while the field has the focus, and ignores what Safari leaves behind afterwards. Opening the terminal doesn't bring up the keyboard, and a tap does.
- `.frosted` is the blurred black behind it. Keep it on a layer of its own, because a backdrop filter inside another one sees nothing.
- `terminal.ts` puts the shell on the screen, and `session.ts` runs it. just-bash starts from nothing for every line, so the session carries over variables, functions, aliases and `$?`.
- `files.ts` writes the content of the site as Markdown files, and `commands.ts` lists the commands, which are in `reading.ts` and `doing.ts`. All of them take their words from `content/`. A command returns lines. They only get boxes, colours and links when a person reads them (`layout.ts` and `ansi.ts`), and stay plain in a pipe.
- `reveal.ts` draws each answer with a line of light. The terminal has the full text from the start, so screen readers and Motion off get it at once.
- `rm -rf /` takes the site down. `erases` in `erase.ts` spots it, `lib/crash.ts` drops what is on the screen, and `islands/gone.ts` shows the error page that stays, with a way back.
- The Node build of just-bash replaces globals such as `performance.now` while a command runs, and the browser build doesn't. The tests load the browser build.

## The service worker

- `worker/sw.ts` configures Serwist, and `main.ts` registers it through `virtual:serwist`, in builds only. It is there for when the connection is gone.
- Pages always come from the network. `index.html` is saved with the script, styles and fonts that it can't start without, and only shows up offline. Serwist answers from its saved files first, so the route for pages goes in front of its own.
- Other files in `/assets` are kept once someone has seen them, and a new version starts over.
- `build/worker.ts` uses the parts of `@serwist/vite` instead of its `serwist()` plugin, which would build the worker before `prerender` has written the pages.

## Link previews

- `/open-graph` exists only in the dev server. It is made of `Logo`, `Headline` and the scene, at 1200 by 630.
- `bun run --cwd apps/web open-graph` photographs it with `Bun.WebView` and writes `public/open-graph.jpg`. Run it after changing the hero, and look at the result before committing it.
- It needs Chrome. On a machine without a GPU, set `BUN_CHROME_PATH` to a `chrome-headless-shell`. Bun starts Chrome with `--disable-gpu`, which kills the scene, so the script starts its own.
- Some apps show it at 16:9 or squarer and cut off both sides, so everything in it keeps a wide margin left and right.
- `pages/head.tsx` writes every meta tag and the JSON-LD from `content/site.ts`. Previews on Vercel point to their own copy of the picture.

## Icons

- `icon.svg` is the gb in black or white, whichever the browser's colours ask for. It is drawn on 16 pixels, so it stays sharp in a tab. `favicon.ico` is the same in red, which shows on both, for browsers that don't take the other one.
- `bun run --cwd apps/web icons` draws that one and the PNGs with the scene itself, and needs a GPU or a Vulkan driver, but no browser. Run it after changing the letters or how they look.
- The icon for home screens lines up with Apple's grid, and is black up to the corners, because the phone rounds them. The maskable one has smaller letters, since launchers may cut off everything outside of a circle that is 80% as wide.
- The manifest is in `pages/files.ts`. Its `display` is `browser`, because this is a page and not an app, and nothing should offer to install it. Leave out what only installed apps use, such as screenshots and shortcuts, even where PWABuilder asks for it.

## Accessibility

- All motion stops with the Motion control, the `motion off` command or reduced motion settings. Nothing may flash more than three times a second.
- The wordmark is decoration. The real name is in the `h1`.
- Every control is a native button or link with a unique name, so agents can use the page. A test lists them.
- Ids come from names through `slug`, so they are the same in every build. A test checks that none is used twice, and that every reference leads somewhere.

## Tests

- `pages.test.ts` reads the HTML of every page. `islands.test.ts` starts the islands on that same HTML and uses it like a person would.
- `worker.test.ts` runs the service worker on its own, with a cache and a network that can fail.
- `setup.ts` fills the gaps in happy-dom, and `wgsl.ts` loads shaders just as the build does, with shorter names. `bunfig.toml` turns both on, and sets the JSX runtime, because Bun doesn't take that from a `tsconfig.json` that another one extends.
- `scene.test.ts` renders real frames. It needs a Vulkan driver, such as `mesa-vulkan-drivers`, and skips itself outside CI when there is none.
- To see the scene in headless Chromium, pass `--enable-unsafe-webgpu --enable-features=Vulkan --use-angle=swiftshader --use-vulkan=swiftshader --use-webgpu-adapter=swiftshader --disable-vulkan-surface --ignore-gpu-blocklist` and open `/?software`.

## WGSL

- Imported modules may export functions, structs and constants, but not bindings.
- What geometry fills in by name, such as `at` in `land.wgsl`, has to be a field of a struct. The build gives plain parameters shorter names.
- `from` and `cast` are reserved words. Flat varyings need `@interpolate(flat, either)`.
- Vertex shaders cannot read storage buffers in compatibility mode, so the blocks of the letters live in a uniform buffer. `MAX_BARS` and `BAR_FLOATS` must match `wordmark.wgsl`, and the segment counts in `scene.ts` must match `grid.wgsl` and `ribbon.wgsl`.

## Skills

Vendor skills are in `.agents/skills`, and `skills-lock.json` pins them. Read `vgpu` before touching shaders and `modern-web-guidance` before adding something that a browser may already do. Update them with `bunx skills update`.

## Deploying

Vercel builds `main`. `vercel.json` pins Bun, because the build image ships an older one. Change it together with `packageManager` in `package.json`. It also sets the headers. Files in `/assets` are kept for a year, but only when they exist, because the 404 page must not be.

Cloudflare sits in front of the site. Its Rocket Loader and Email Obfuscation rewrite the page, so both have to stay off.
