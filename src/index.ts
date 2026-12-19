// A free, read-only MCP server on Cloudflare Workers.
// It gives agents three tools over a public reading list (ML articles, grouped into "roads").
// You pay nothing: Workers' free plan covers 100,000 requests a day,
// and the agent that calls these tools runs (and pays for) its own model.
import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { z } from "zod";

import { loadData } from "./data.ts";
import { asText, noMatch, readDetail, shortRead, unknownRoad } from "./results.ts";
import { searchReads } from "./search.ts";

function createServer() {
  const server = new McpServer({ name: "ml-reading-map", version: "1.0.0" }, {
    instructions: "Call list_roads to see the subjects. Call search_reads to find reads on a "
      + "topic, ordered basics first. Call get_read for one read by id.",
  });

  server.registerTool("list_roads", {
    title: "List reading roads",
    annotations: {
      title: "List reading roads", readOnlyHint: true, destructiveHint: false, openWorldHint: false,
    },
    description: "List the roads (topics) in the ML reading list, with the question each answers.",
    inputSchema: z.object({}),
  }, async () => {
    const data = await loadData();
    return asText(data.roads);
  });

  server.registerTool("search_reads", {
    title: "Search reads",
    annotations: {
      title: "Search reads", readOnlyHint: true, destructiveHint: false, openWorldHint: false,
    },
    description: "Find articles by words in the title, author or why-read note. Optional road id.",
    inputSchema: z.object({
      query: z.string().min(1).max(100), road: z.string().max(40).optional(),
    }),
  }, async ({ query, road }) => {
    const data = await loadData();
    if (road && !data.roads.some((r) => r.id === road)) return unknownRoad(data, road);
    const hits = searchReads(data, query, road);
    if (hits.length === 0) return noMatch(data, query);
    const shown = hits.slice(0, 10).map(shortRead);
    return asText(hits.length > 10 ? { total: hits.length, shown: 10, reads: shown } : shown);
  });

  server.registerTool("get_read", {
    title: "Get one read",
    annotations: {
      title: "Get one read", readOnlyHint: true, destructiveHint: false, openWorldHint: false,
    },
    description: "Everything about one article, by the id that search_reads returned.",
    inputSchema: z.object({ id: z.string().max(80) }),
  }, async ({ id }) => {
    const data = await loadData();
    const read = data.items.find((item) => item.id === id);
    if (!read) return asText({ error: "no read with that id; use an id from search_reads" }, true);
    return asText(readDetail(data, read));
  });

  return server;
}

type Env = { OPENAI_CHALLENGE?: string };

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext) {
    // ChatGPT's directory checks you own the server by reading this token (set it as a secret).
    if (new URL(request.url).pathname === "/.well-known/openai-apps-challenge") {
      return new Response(env.OPENAI_CHALLENGE ?? "", { status: env.OPENAI_CHALLENGE ? 200 : 404 });
    }
    return createMcpHandler(() => createServer(), { route: "/mcp" })(request, env, ctx);
  },
};
