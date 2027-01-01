import type { ToolName } from './stack-marks'

export interface Tool {
  name: ToolName
  href: string
  detail: string
}

export interface Shelf {
  name: string
  tools: readonly Tool[]
}

// Six tools on a shelf fill every row, whether it has one, two or three columns.
export const STACK: readonly Shelf[] = [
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
    name: 'Interface',
    tools: [
      {
        name: 'Next.js',
        href: 'https://nextjs.org',
        detail:
          'My default for products, including the acquisition funnel I rebuilt at Evolve.'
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
        name: 'OpenTelemetry',
        href: 'https://opentelemetry.io',
        detail:
          'Traces from the browser to the model call, so I can see what an agent did and why.'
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
        name: 'Mastra',
        href: 'https://mastra.ai',
        detail:
          'For agents that need memory, workflows, and evals more than they need another prompt.'
      },
      {
        name: 'Claude Managed Agents',
        href: 'https://platform.claude.com/docs/en/managed-agents/overview',
        detail:
          'Runs the internal agents I built at Evolve, with custom tools, skills, and memory.'
      },
      {
        name: 'OpenRouter',
        href: 'https://openrouter.ai',
        detail:
          'One API key for every model, which makes them easy to compare and easy to replace.'
      }
    ]
  },
  {
    name: 'Workbench',
    tools: [
      {
        name: 'Claude Code',
        href: 'https://claude.com/product/claude-code',
        detail:
          'Writes most of my code, from one-line fixes to the whole of this site.'
      },
      {
        name: 'Codex',
        href: 'https://openai.com/codex/',
        detail:
          'A second opinion for reviews, and for problems that deserve two different answers.'
      },
      {
        name: 'T3 Code',
        href: 'https://t3.codes',
        detail:
          'One window for all of my coding agents, so I can supervise several at once.'
      },
      {
        name: 'Grok Build',
        href: 'https://grok.com/product/build',
        detail:
          'Another agent in the terminal, for when I want a fast draft or a fresh pair of eyes.'
      },
      {
        name: 'Grok Bot',
        href: 'https://grok.com/product/bot',
        detail:
          'Always on, with a computer of its own, for the errands that don’t need me watching.'
      },
      {
        name: 'MCP',
        href: 'https://modelcontextprotocol.io',
        detail:
          'Connects the agents to everything outside the repo, for better or worse.'
      }
    ]
  }
]
