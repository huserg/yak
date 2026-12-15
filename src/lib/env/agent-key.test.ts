import { describe, expect, it } from "vitest";
import { formatKey, generateKey, parseKey, toBase64 } from "./crypto";
import { agentKey, parseAgentKey } from "./agent-key";

describe("agent key", () => {
  it("round-trips a manual key", () => {
    const keyString = formatKey(generateKey());
    const text = agentKey({ id: "a", label: "P", kind: "manual", keyString });
    expect(text).toBe(keyString);
    expect(parseAgentKey(text)).toEqual({ kind: "manual", secret: parseKey(keyString) });
  });

  it("round-trips a passkey secret", () => {
    const secret = new Uint8Array(32).map((_, i) => i * 7 + 250);
    const text = agentKey({ id: "b", label: "P", kind: "passkey", secretB64: toBase64(secret) });
    expect(text).toMatch(/^pk-[A-Za-z0-9_-]+$/);
    expect(parseAgentKey(text)).toEqual({ kind: "passkey", secret });
  });

  it("rejects garbage", () => {
    expect(parseAgentKey("hello")).toBeNull();
    expect(parseAgentKey("pk-")).toBeNull();
    expect(parseAgentKey("pk-***")).toBeNull();
    expect(parseAgentKey("pk-AA")).toBeNull();
  });
});
