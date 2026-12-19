# Give agents free tools: a zero-cost remote MCP server

One file ([src/index.ts](src/index.ts), about 70 lines) that turns a public JSON file into three
tools any agent can call: Claude, Claude Code, or ChatGPT on plans that allow custom MCP servers.

- **You pay nothing to host it.** Cloudflare Workers' free plan covers 100,000 requests a day.
- **You pay nothing to run a model.** The person's own agent (Claude, ChatGPT…) decides when to
  call your tools and pays for its own tokens. You only ship the tools and the data.
- **No login, no database.** It's read-only and reads a public file, so there's no auth to set up.

The data here is a public ML reading list
([the reading map](https://h3-albakar.github.io/reading-map/)). To use your own data, change
`DATA_URL` and the three tools.

## Tools

| Tool | What it does |
| --- | --- |
| `list_roads` | The topics in the list, with the question each one answers |
| `search_reads(query, road?)` | Articles matching the words (whole words, road names and ideas too), basics first |
| `get_read(id)` | Everything about one article |

## Run it on your machine

```sh
npm install
npx wrangler dev          # MCP endpoint: http://localhost:8787/mcp
```

## Put it online (free)

```sh
npx wrangler login        # opens the browser; a free Cloudflare account is enough
npx wrangler deploy       # prints https://ml-reading-map.<your-subdomain>.workers.dev
```

Your MCP URL is that address plus `/mcp`.

## Connect an agent

- **Claude (web and desktop):** Settings → Connectors → Add custom connector → paste the URL.
  Works on every plan; the Free plan allows one custom connector.
- **Claude Code:** `claude mcp add --transport http ml-reading-map https://<your-url>/mcp`
- **ChatGPT:** custom MCP servers are added in developer mode, on the paid plans that allow it
  (check OpenAI's help page "Connecting custom MCP servers in ChatGPT" for your plan).

Then ask something like "Using the reading list, what should I read first to understand
attention?" and watch it call `search_reads` and `get_read`.

## Limits worth knowing

- Free Workers: 100,000 requests a day and 10 ms of CPU per request (waiting on `fetch` doesn't
  count). Past the daily limit, requests fail until the next day; nothing is charged.
- No auth means anyone with the URL can call it. Fine for public, read-only data; add OAuth
  (Cloudflare's `workers-oauth-provider`) before exposing anything private or anything that writes.

## Status and privacy

This is a proof of concept. It is read-only, needs no login and stores nothing: see [PRIVACY.md](PRIVACY.md). The `listing/` folder holds what was submitted to the Claude and ChatGPT directories.
