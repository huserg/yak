import { mkdtempSync, readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseCallback, runLogin } from "./login";

const STATE = "a".repeat(64);

function params(overrides: Record<string, string> = {}): URLSearchParams {
  return new URLSearchParams({
    state: STATE,
    kind: "manual",
    label: "Perso",
    secret: "ABCD-EFGH",
    ...overrides,
  });
}

describe("parseCallback", () => {
  it("accepts valid params", () => {
    expect(parseCallback(params(), STATE)).toEqual({
      kind: "manual",
      label: "Perso",
      secret: "ABCD-EFGH",
    });
  });

  it("rejects wrong state, missing secret and unknown kind", () => {
    expect(parseCallback(params({ state: "b".repeat(64) }), STATE)).toBeNull();
    expect(parseCallback(params({ state: "short" }), STATE)).toBeNull();
    expect(parseCallback(params({ secret: "" }), STATE)).toBeNull();
    expect(parseCallback(params({ kind: "other" }), STATE)).toBeNull();
  });
});

type Ready = { url: string; port: number; state: string };

function start(verify: () => Promise<boolean>, timeoutMs = 5000) {
  const configPath = join(mkdtempSync(join(tmpdir(), "pos-login-")), "mcp.json");
  let resolveReady: (r: Ready) => void;
  const ready = new Promise<Ready>((r) => (resolveReady = r));
  const done = runLogin({
    baseUrl: "https://x.test",
    port: 0,
    timeoutMs,
    configPath,
    verify,
    onReady: (r) => resolveReady(r),
  });
  return { configPath, ready, done };
}

function post(port: number, body: URLSearchParams) {
  return fetch(`http://127.0.0.1:${port}/callback`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });
}

describe("runLogin", () => {
  it("announces the link url", async () => {
    const { ready, done } = start(async () => true);
    const { url, port, state } = await ready;
    expect(url).toBe(`https://x.test/lier?port=${port}&state=${state}`);
    expect(state).toMatch(/^[0-9a-f]{64}$/);
    await post(port, params({ state }));
    await done;
  });

  it("rejects wrong state and keeps listening", async () => {
    const { ready, done } = start(async () => true);
    const { port, state } = await ready;
    expect((await post(port, params())).status).toBe(400);
    expect((await post(port, params({ state }))).status).toBe(200);
    await expect(done).resolves.toMatchObject({ envLabel: "Perso" });
  });

  it("refuses a secret that fails verification", async () => {
    let ok = false;
    const { ready, done } = start(async () => ok);
    const { port, state } = await ready;
    expect((await post(port, params({ state }))).status).toBe(400);
    ok = true;
    expect((await post(port, params({ state }))).status).toBe(200);
    await done;
  });

  it("writes the config on success", async () => {
    const { ready, done, configPath } = start(async () => true);
    const { port, state } = await ready;
    const response = await post(port, params({ state, kind: "passkey" }));
    expect(await response.text()).toContain("Relié à « Perso »");
    await done;
    expect(JSON.parse(readFileSync(configPath, "utf8"))).toEqual({
      baseUrl: "https://x.test",
      envLabel: "Perso",
      kind: "passkey",
      secret: "ABCD-EFGH",
    });
    expect(statSync(configPath).mode & 0o777).toBe(0o600);
  });

  it("ignores GET so the secret never travels in a URL", async () => {
    const { ready, done } = start(async () => true);
    const { port, state } = await ready;
    const response = await fetch(`http://127.0.0.1:${port}/callback?${params({ state })}`);
    expect(response.status).toBe(404);
    await post(port, params({ state }));
    await done;
  });

  it("times out", async () => {
    const { done } = start(async () => true, 50);
    await expect(done).rejects.toThrow("délai dépassé");
  });
});
