import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  decryptDoc,
  deriveKeys,
  encryptDoc,
  formatKey,
  generateKey,
  parseKey,
} from "@/lib/env/crypto";
import { addTaskStructured } from "@/lib/env/mutations";
import { emptyDoc, type EnvDoc } from "@/lib/env/types";
import type { McpConfig } from "./config";
import { createRemote, ToolError } from "./remote";

const config: McpConfig = {
  baseUrl: "https://x.test",
  envLabel: "Test",
  kind: "manual",
  secret: formatKey(generateKey()),
};

type Stored = { version: number; blob: string } | null;

// In-memory /api/sync. `beforePut` runs ahead of each PUT so a test can
// simulate the web app writing in between the MCP's pull and push.
let stored: Stored;
let puts: number;
let beforePut: (() => Promise<void>) | null;
let failGet: boolean;

async function encKey() {
  return (await deriveKeys(parseKey(config.secret)!)).encKey;
}

async function storedDoc(): Promise<EnvDoc> {
  return decryptDoc(stored!.blob, await encKey());
}

async function externalWrite(title: string) {
  const current = stored ? await storedDoc() : emptyDoc();
  const { doc } = addTaskStructured(current, "2026-W51", "Web", title, 5);
  stored = {
    version: (stored?.version ?? 0) + 1,
    blob: await encryptDoc(doc, await encKey()),
  };
}

beforeEach(() => {
  stored = null;
  puts = 0;
  beforePut = null;
  failGet = false;
  vi.stubGlobal("fetch", async (_url: string, init?: RequestInit) => {
    if (!init?.method) {
      if (failGet) return new Response("", { status: 500 });
      if (!stored) return new Response("{}", { status: 404 });
      return Response.json(stored);
    }
    puts++;
    if (beforePut) await beforePut();
    const body = JSON.parse(String(init.body)) as { baseVersion: number; blob: string };
    const version = stored?.version ?? 0;
    if (stored && body.baseVersion !== version) {
      return Response.json(stored, { status: 409 });
    }
    stored = { version: version + 1, blob: body.blob };
    return Response.json({ version: stored.version });
  });
});

afterEach(() => vi.unstubAllGlobals());

const addMcpTask = (doc: EnvDoc) => addTaskStructured(doc, "2026-W51", "Mcp", "from mcp", 10);

describe("remote", () => {
  it("pushes version 0 on an empty environment", async () => {
    const remote = await createRemote(config);
    const result = await remote.apply(addMcpTask);
    expect(result.taskId).toBeDefined();
    expect(stored?.version).toBe(1);
    expect((await storedDoc()).tasks.map((t) => t.title)).toEqual(["from mcp"]);
  });

  it("keeps a concurrent remote change", async () => {
    await externalWrite("first");
    beforePut = async () => {
      beforePut = null;
      await externalWrite("concurrent");
    };
    const remote = await createRemote(config);
    await remote.apply(addMcpTask);
    const titles = (await storedDoc()).tasks.map((t) => t.title).sort();
    expect(titles).toEqual(["concurrent", "first", "from mcp"]);
  });

  it("does not push on mutation error", async () => {
    const remote = await createRemote(config);
    await expect(
      remote.apply((doc) => ({ doc, error: "titre requis" })),
    ).rejects.toThrow(new ToolError("titre requis"));
    expect(puts).toBe(0);
  });

  it("does not push when unchanged", async () => {
    await externalWrite("first");
    const remote = await createRemote(config);
    await remote.apply((doc) => ({ doc }));
    expect(puts).toBe(0);
  });

  it("fails cleanly when pull errors", async () => {
    failGet = true;
    const remote = await createRemote(config);
    await expect(remote.apply(addMcpTask)).rejects.toThrow(
      new ToolError("synchronisation impossible"),
    );
    await expect(remote.load()).rejects.toBeInstanceOf(ToolError);
    expect(puts).toBe(0);
  });

  it("gives up after 3 conflicts", async () => {
    await externalWrite("first");
    beforePut = () => externalWrite("again");
    const remote = await createRemote(config);
    await expect(remote.apply(addMcpTask)).rejects.toThrow(
      new ToolError("conflit de synchronisation"),
    );
    expect(puts).toBe(3);
  });

  it("load decrypts the stored doc", async () => {
    await externalWrite("first");
    const remote = await createRemote(config);
    expect((await remote.load()).tasks.map((t) => t.title)).toEqual(["first"]);
  });
});
