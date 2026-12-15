import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { formatKey, generateKey, toBase64 } from "@/lib/env/crypto";
import { emptyDoc } from "@/lib/env/types";
import { writeConfig, type McpConfig } from "./config";
import { ToolError, type Remote } from "./remote";
import { resolveConfig, runTool } from "./run-tool";
import { createHandlers } from "./tools";

const remote: Remote = {
  async load() {
    return emptyDoc();
  },
  async apply(fn) {
    const result = fn(emptyDoc());
    if (result.error) throw new ToolError(result.error);
    return result;
  },
};
const handlers = createHandlers(async () => remote);

describe("runTool", () => {
  it("runs a tool with JSON args", async () => {
    const result = (await runTool(handlers, "list_tasks", '{"week":"2026-W51"}')) as {
      week: string;
    };
    expect(result.week).toBe("2026-W51");
    expect(await runTool(handlers, "list_projects", undefined)).toEqual([]);
  });

  it("rejects unknown tools", async () => {
    await expect(runTool(handlers, "drop_all", undefined)).rejects.toThrow("outil inconnu");
  });

  it("rejects invalid JSON", async () => {
    await expect(runTool(handlers, "list_tasks", "{week")).rejects.toThrow("JSON invalide");
  });

  it("rejects missing fields", async () => {
    await expect(runTool(handlers, "add_task", '{"title":"x"}')).rejects.toThrow("project");
  });
});

const sample: McpConfig = {
  baseUrl: "https://x.test",
  envLabel: "Perso",
  kind: "manual",
  secret: formatKey(generateKey()),
};

function paths() {
  const dir = mkdtempSync(join(tmpdir(), "yak-cfg-"));
  return { config: join(dir, "yak.json"), legacy: join(dir, "old.json") };
}

describe("resolveConfig", () => {
  it("prefers YAK_KEY", () => {
    const p = paths();
    writeConfig(sample, p.config);
    const secret = new Uint8Array(32).fill(3);
    const key = `pk-${toBase64(secret).replace(/=+$/, "")}`;
    expect(resolveConfig({ YAK_KEY: key, YAK_URL: "https://y.test" }, p)).toEqual({
      baseUrl: "https://y.test",
      envLabel: "YAK_KEY",
      kind: "passkey",
      secret: toBase64(secret),
    });
  });

  it("rejects an unreadable YAK_KEY", () => {
    expect(() => resolveConfig({ YAK_KEY: "nope" }, paths())).toThrow(ToolError);
  });

  it("reads the config file, then the legacy path", () => {
    const p = paths();
    expect(resolveConfig({}, p)).toBeNull();
    writeConfig(sample, p.legacy);
    expect(resolveConfig({}, p)).toEqual(sample);
    writeConfig({ ...sample, envLabel: "Neuf" }, p.config);
    expect(resolveConfig({}, p)?.envLabel).toBe("Neuf");
  });
});
