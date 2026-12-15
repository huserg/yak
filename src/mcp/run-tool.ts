import { z } from "zod";
import { toBase64 } from "@/lib/env/crypto";
import { parseAgentKey } from "@/lib/env/agent-key";
import { CANONICAL_ORIGIN } from "@/lib/hosts";
import { configPath, legacyConfigPath, readConfig, type McpConfig } from "./config";
import { ToolError } from "./remote";
import { TOOL_DEFS } from "./tool-defs";
import type { Handlers } from "./tools";

export const DEFAULT_URL = CANONICAL_ORIGIN;

export async function runTool(
  handlers: Handlers,
  name: string,
  rawArgs: string | undefined,
): Promise<unknown> {
  const def = TOOL_DEFS.find((d) => d.name === name);
  if (!def) throw new ToolError(`outil inconnu : ${name} (liste : node yak.mjs tools)`);
  let args: unknown;
  try {
    args = JSON.parse(rawArgs ?? "{}");
  } catch {
    throw new ToolError("arguments JSON invalides");
  }
  const parsed = z.object(def.input).safeParse(args);
  if (!parsed.success) {
    const detail = parsed.error.issues
      .map((i) => `${i.path.join(".") || "arguments"} : ${i.message}`)
      .join(", ");
    throw new ToolError(`arguments invalides pour ${name} (${detail})`);
  }
  const handler = handlers[def.name] as (input: unknown) => Promise<unknown>;
  return handler(parsed.data);
}

// YAK_KEY lets an agent in a sandbox work without a config file.
export function resolveConfig(
  env: Record<string, string | undefined>,
  paths = { config: configPath(), legacy: legacyConfigPath() },
): McpConfig | null {
  if (env.YAK_KEY) {
    const key = parseAgentKey(env.YAK_KEY);
    if (!key) throw new ToolError("YAK_KEY illisible (copie-la depuis Réglages, Clé pour un agent)");
    return {
      baseUrl: env.YAK_URL ?? DEFAULT_URL,
      envLabel: "YAK_KEY",
      kind: key.kind,
      secret: key.kind === "manual" ? env.YAK_KEY.trim() : toBase64(key.secret),
    };
  }
  return readConfig(paths.config) ?? readConfig(paths.legacy);
}
