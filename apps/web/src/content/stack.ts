import type { ToolName } from './stack-marks'

export interface Link {
  name: ToolName
  href: string
}

export interface Tool extends Link {
  detail: string
}

export interface Shelf {
  name: string
  tools: readonly Tool[]
}

/** One window, and the coding agents it drives. */
export interface Graph {
  name: string
  detail: string
  hub: Link
  agents: readonly Link[]
}

export const toolsOf = (shelf: Shelf | Graph): readonly Link[] =>
  'hub' in shelf ? [shelf.hub, ...shelf.agents] : shelf.tools

// From the top of the pile to the bottom, so each shelf rests on the next one.
export const STACK: readonly (Shelf | Graph)[] = [
  {
    name: 'Interface',
    tools: [
      {
        name: 'Next.js',
        href: 'https://nextjs.org',
        detail: 'My default for products, including Evolve’s homeowner funnel.'
      },
      {
        name: 'Vite',
        href: 'https://vite.dev',
        detail:
          'For anything that doesn’t need a server, like the static site you’re looking at.'
      },
      {
        name: 'React',
        href: 'https://react.dev',
        detail:
          'I’ve built interfaces with it since 2018 and still haven’t found a good reason to stop.'
      },
      {
        name: 'Tailwind CSS',
        href: 'https://tailwindcss.com',
        detail:
          'Styles sit next to the markup, where both the agents and I can see what they do.'
      },
      {
        name: 'shadcn/ui',
        href: 'https://ui.shadcn.com',
        detail:
          'Components I own and can take apart, which is where my design systems start.'
      },
      {
        name: 'TanStack Query',
        href: 'https://tanstack.com/query',
        detail:
          'Caching and optimistic updates, so the interface never waits for the server.'
      }
    ]
  },
  {
    name: 'Foundation',
    tools: [
      {
        name: 'Bun',
        href: 'https://bun.com',
        detail:
          'Installs, runs, tests, lints, and bundles almost everything I write, this site included.'
      },
      {
        name: 'TypeScript',
        href: 'https://www.typescriptlang.org',
        detail:
          'One language from database to browser, and strict enough to catch the agents out.'
      },
      {
        name: 'oRPC',
        href: 'https://orpc.dev',
        detail:
          'Typed APIs that my apps and my agents call the same way, with OpenAPI for everybody else.'
      },
      {
        name: 'Drizzle ORM',
        href: 'https://orm.drizzle.team',
        detail:
          'Schemas and migrations live in TypeScript, and the queries still read like SQL.'
      },
      {
        name: 'Better Auth',
        href: 'https://better-auth.com',
        detail:
          'Passkeys, sessions, and API keys, all kept in a database that belongs to me.'
      },
      {
        name: 'Zod',
        href: 'https://zod.dev',
        detail:
          'A schema at every boundary, because people and models are equally creative with input.'
      }
    ]
  },
  {
    name: 'Infrastructure',
    tools: [
      {
        name: 'Cloudflare Workers',
        href: 'https://workers.cloudflare.com',
        detail:
          'Where my APIs and side projects run, close to whoever is using them.'
      },
      {
        name: 'Durable Objects',
        href: 'https://developers.cloudflare.com/durable-objects/',
        detail:
          'Small stateful servers for anything live, or anything two agents might touch at once.'
      },
      {
        name: 'Vercel',
        href: 'https://vercel.com',
        detail:
          'Hosts my Next.js apps and this site, with a preview of every branch to argue over.'
      },
      {
        name: 'Neon',
        href: 'https://neon.com',
        detail:
          'PostgreSQL that branches like Git, so an agent can wreck a copy instead of the original.'
      },
      {
        name: 'AWS',
        href: 'https://aws.amazon.com',
        detail:
          'Pallet ran on Aurora, AppSync, and Amplify, and it’s still home for most companies.'
      },
      {
        name: 'Infisical',
        href: 'https://infisical.com',
        detail:
          'Keeps the secrets of every app and environment out of my repositories and my prompts.'
      },
      {
        name: 'PostHog',
        href: 'https://posthog.com',
        detail:
          'Product analytics, session replay, feature flags, experiments, and surveys in one place.'
      },
      {
        name: 'OpenTelemetry',
        href: 'https://opentelemetry.io',
        detail:
          'Traces from the browser to the model call, with Sentry to tell me what broke and why.'
      },
      {
        name: 'Tailscale',
        href: 'https://tailscale.com',
        detail:
          'A private network for my personal services, which the rest of the internet can’t see.'
      }
    ]
  },
  {
    name: 'Agents',
    tools: [
      {
        name: 'AI SDK',
        href: 'https://ai-sdk.dev',
        detail:
          'Streaming, tool calls, and structured output from any model through one interface.'
      },
      {
        name: 'Chat SDK',
        href: 'https://chat-sdk.dev',
        detail:
          'One bot for Slack, Teams, Discord, and wherever else the conversation already is.'
      },
      {
        name: 'eve',
        href: 'https://eve.dev',
        detail:
          'Agents as folders of TypeScript and Markdown that survive a crash or a deploy.'
      },
      {
        name: 'OpenRouter',
        href: 'https://openrouter.ai',
        detail:
          'One API key for every model, which makes them easy to compare and easy to replace.'
      },
      {
        name: 'Grok Bot',
        href: 'https://grok.com/product/bot',
        detail:
          'Always on, with a computer of its own, for the errands that don’t need me watching.'
      },
      {
        name: 'Obsidian',
        href: 'https://obsidian.md',
        detail:
          'My notes, and the context my agents start from, in one folder of plain Markdown.'
      }
    ]
  },
  {
    name: 'Harnesses',
    detail:
      'I build through T3 Code, which lets me switch between the right harnesses and models for the job. I use GPT to glaze my self-esteem, Claude for moral lectures, Grok to ignore Claude’s lectures, and Gemini to simulate empathy.',
    hub: { name: 'T3 Code', href: 'https://t3.codes' },
    agents: [
      { name: 'Claude Code', href: 'https://claude.com/product/claude-code' },
      { name: 'Codex', href: 'https://openai.com/codex/' },
      { name: 'Grok Build', href: 'https://grok.com/product/build' },
      { name: 'OpenCode', href: 'https://opencode.ai' },
      { name: 'Antigravity', href: 'https://antigravity.google' }
    ]
  },
  {
    name: 'Workbench',
    tools: [
      {
        name: 'Linear',
        href: 'https://linear.app',
        detail:
          'Project planning and tracking, quick enough that updating an issue beats explaining why I didn’t.'
      },
      {
        name: 'GitHub',
        href: 'https://github.com',
        detail:
          'Hosts my code and runs the CI in Actions, with an uptime that is still working on its third nine.'
      },
      {
        name: 'Tower',
        href: 'https://www.git-tower.com',
        detail:
          'Git with the history in plain sight, which helps when several agents are writing it at once.'
      },
      {
        name: 'Kaleidoscope',
        href: 'https://kaleidoscope.app',
        detail:
          'Where I read the diffs, and settle the merges that the agents would rather not discuss.'
      },
      {
        name: 'Greptile',
        href: 'https://www.greptile.com',
        detail:
          'Reviews every pull request with the whole codebase in mind, and never gets tired of me.'
      },
      {
        name: 'CleanShot X',
        href: 'https://cleanshot.com',
        detail:
          'Screenshots and recordings, mostly of bugs, with arrows that point at what I meant.'
      },
      {
        name: 'HyperFrames',
        href: 'https://hyperframes.heygen.com',
        detail:
          'A video studio that renders HTML, so an agent can edit a film like any other page.'
      },
      {
        name: 'Bloodshot',
        href: 'https://github.com/anomalyco/bloodshot',
        detail:
          'The other video studio, where a film is code from the first cut to the last.'
      }
    ]
  }
]
