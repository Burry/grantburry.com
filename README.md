<h1 align="center">
  <a href="https://grantburry.com">
    <img src="apps/web/public/open-graph.jpg" alt="Grant Burry" />
    <br />
    grantburry.com
  </a>
</h1>

My personal site. It is static HTML with a WebGPU scene on top, built with [Bun](https://bun.com), [Vite](https://vite.dev), [Tailwind CSS](https://tailwindcss.com) and [vgpu](https://www.npmjs.com/package/vgpu). The pages are JSX without a framework, and the rest is plain TypeScript.

## Run it

You need Bun 1.5 or newer.

```bash
bun install
bun dev
```

Then open [localhost:3000](http://localhost:3000).

| Command           | What it does                                |
| ----------------- | ------------------------------------------- |
| `bun dev`         | Start the dev server                        |
| `bun run build`   | Write the static site to `apps/web/dist`    |
| `bun run preview` | Serve the build                             |
| `bun run verify`  | Check types, lint, formatting and run tests |

The picture above is a photo of the site's own components. Run `bun run --cwd apps/web open-graph` to take it again after changing the hero.

The stack is a pile of blocks with its own small physics engine, which always lands in the same triangle. Pick one up and throw it at the rest, if you like.

The globe is made of 40,962 cells, and its land takes up five kilobytes. Drag it around, or pick a place to fly there.

Press ⌘K on the site for a terminal. It is [just-bash](https://github.com/vercel-labs/just-bash) in [wterm](https://github.com/vercel-labs/wterm), and the files in it are the page.

[AGENTS.md](AGENTS.md) explains how the code fits together.

## License

[MIT](LICENSE). The company logos belong to their owners.
