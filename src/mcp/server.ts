import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import pkg from "../../package.json";
import { ToolError, type Remote } from "./remote";
import { TOOL_DEFS } from "./tool-defs";
import { createHandlers } from "./tools";

async function run(fn: () => Promise<unknown>) {
  try {
    return { content: [{ type: "text" as const, text: JSON.stringify(await fn()) }] };
  } catch (error) {
    if (!(error instanceof ToolError)) throw error;
    return { content: [{ type: "text" as const, text: error.message }], isError: true };
  }
}

export async function startServer(getRemote: () => Promise<Remote>): Promise<void> {
  const handlers = createHandlers(getRemote);
  const server = new McpServer({ name: "yak", version: pkg.version });
  for (const def of TOOL_DEFS) {
    const handler = handlers[def.name] as (input: unknown) => Promise<unknown>;
    server.registerTool(
      def.name,
      { description: def.description, inputSchema: def.input },
      (input: unknown) => run(() => handler(input)),
    );
  }
  await server.connect(new StdioServerTransport());
}
