import { afterEach, describe, expect, it, vi } from "vitest";
import { pullBlob, pushBlob } from "./sync";

function stubFetch(): string[] {
  const urls: string[] = [];
  vi.stubGlobal("fetch", async (url: string) => {
    urls.push(url);
    return new Response(JSON.stringify({ version: 1, blob: "x" }), { status: 200 });
  });
  return urls;
}

afterEach(() => vi.unstubAllGlobals());

describe("sync base url", () => {
  it("pullBlob uses the base url", async () => {
    const urls = stubFetch();
    await pullBlob("k", "https://x.test");
    await pullBlob("k");
    expect(urls).toEqual(["https://x.test/api/sync", "/api/sync"]);
  });

  it("pushBlob uses the base url", async () => {
    const urls = stubFetch();
    await pushBlob("k", 0, "b", "https://x.test");
    await pushBlob("k", 0, "b");
    expect(urls).toEqual(["https://x.test/api/sync", "/api/sync"]);
  });
});

describe("sync timeout", () => {
  it("bounds both requests with an abort signal", async () => {
    const signals: unknown[] = [];
    vi.stubGlobal("fetch", async (_url: string, init?: RequestInit) => {
      signals.push(init?.signal);
      return new Response(JSON.stringify({ version: 1, blob: "x" }), { status: 200 });
    });
    await pullBlob("k");
    await pushBlob("k", 0, "b");
    expect(signals.every((s) => s instanceof AbortSignal)).toBe(true);
  });
});
