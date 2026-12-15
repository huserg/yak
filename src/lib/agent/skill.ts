import { createHash } from "node:crypto";
import { z } from "zod";
import { CANONICAL_ORIGIN } from "@/lib/hosts";
import { TOOL_DEFS } from "@/mcp/tool-defs";

const DESCRIPTION =
  "Manage the user's weekly tasks and time tracking in Yak (yak.huser.network): list, add, update and complete tasks, log and edit time entries. Use when the user asks about their todo list, their week, deadlines, or time spent on projects in Yak. Runs a local CLI that encrypts on the machine, the server never sees plain data.";

// Never built from forwarding headers: a spoofed host cached by the CDN would
// point agents at someone else's CLI.
export function publicOrigin(headers: Headers): string {
  const host = headers.get("host") ?? "";
  return /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ? `http://${host}` : CANONICAL_ORIGIN;
}

function toolSection(def: (typeof TOOL_DEFS)[number]): string {
  const schema = z.toJSONSchema(z.object(def.input)) as {
    properties?: Record<string, { description?: string; type?: unknown; anyOf?: unknown }>;
    required?: string[];
  };
  const args = Object.entries(schema.properties ?? {}).map(([name, prop]) => {
    const required = schema.required?.includes(name) ? "required" : "optional";
    const type = JSON.stringify(prop.type ?? prop.anyOf ?? "any");
    return `- \`${name}\` (${required}, ${type})${prop.description ? `: ${prop.description}` : ""}`;
  });
  return [`### ${def.name}`, "", def.description, "", ...(args.length ? args : ["No arguments."])].join("\n");
}

export function skillMarkdown(origin: string): string {
  return `---
name: yak
description: ${JSON.stringify(DESCRIPTION)}
---

# Yak

Yak (« Yak shaving... or not! ») is a weekly task and time tracker. Data is end-to-end
encrypted: this skill runs a small CLI that decrypts locally with the user's key.

## Setup

Requires Node.js 20 or later.

\`\`\`bash
curl -fsSL ${origin}/yak.mjs -o yak.mjs
export YAK_URL=${origin}
\`\`\`

Authentication, pick one:

- \`YAK_KEY\` environment variable: the user copies it in Yak, Réglages, « Clé pour un agent ».
  Ask the user to set it; never ask them to paste it into the conversation.
- \`node yak.mjs login\`: prints a link the user opens in the browser where Yak is unlocked.
- \`printf %s "$YAK_KEY" | node yak.mjs login --key\`: reads the agent key on stdin and saves
  it in \`~/.config/yak/config.json\` (mode 0600).

Check with \`node yak.mjs status\`.

## Usage

\`\`\`bash
node yak.mjs tools                                  # tools and their JSON arguments
node yak.mjs list_tasks '{"week":"2026-W51"}'       # JSON on stdout
node yak.mjs add_task '{"title":"Review PR","project":"Web","deadline":"2026-12-18"}'
\`\`\`

Errors go to stderr with exit code 1. The same tools are available as an MCP server:
\`node yak.mjs serve\` (stdio).

Rules:

- Never print, log or echo the key.
- Reuse the ids returned by list and add calls; do not invent them.
- Tasks have no day of their own: to put a task on a day, set its deadline.
- Weeks are ISO weeks like \`2026-W51\`, dates are \`YYYY-MM-DD\`.

## Tools

${TOOL_DEFS.map(toolSection).join("\n\n")}
`;
}

export function skillIndex(origin: string) {
  const digest = createHash("sha256").update(skillMarkdown(origin), "utf8").digest("hex");
  return {
    $schema: "https://schemas.agentskills.io/discovery/0.2.0/schema.json",
    skills: [
      {
        name: "yak",
        type: "skill-md",
        description: DESCRIPTION,
        url: "/.well-known/agent-skills/yak/SKILL.md",
        digest: `sha256:${digest}`,
      },
    ],
  };
}

export function llmsText(origin: string): string {
  return `# Yak

> Weekly task and time tracker, end-to-end encrypted. Yak shaving... or not!

Agents manage tasks and time through a local CLI that encrypts on the user's machine; the
server only stores ciphertext, so there is no plain HTTP API.

## Agents

- [Agent skill](${origin}/.well-known/agent-skills/yak/SKILL.md): setup, authentication and tools
- [Skill index](${origin}/.well-known/agent-skills/index.json): agent-skills discovery
- [CLI](${origin}/yak.mjs): single file, \`node yak.mjs\`, also an MCP server (\`serve\`)

## About

- [Confidentialité](${origin}/confidentialite): what the server stores
- [CGU](${origin}/cgu)
`;
}
