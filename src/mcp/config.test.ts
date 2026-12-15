import { mkdtempSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { formatKey, generateKey, toBase64 } from "@/lib/env/crypto";
import {
  configPath,
  deleteConfig,
  readConfig,
  secretBytes,
  writeConfig,
  type McpConfig,
} from "./config";

const sample: McpConfig = {
  baseUrl: "https://x.test",
  envLabel: "Perso",
  kind: "manual",
  secret: formatKey(generateKey()),
};

function tempPath(): string {
  return join(mkdtempSync(join(tmpdir(), "pos-mcp-")), "nested", "mcp.json");
}

afterEach(() => vi.unstubAllEnvs());

describe("mcp config", () => {
  it("round-trips and writes mode 0600", () => {
    const path = tempPath();
    writeConfig(sample, path);
    expect(readConfig(path)).toEqual(sample);
    expect(statSync(path).mode & 0o777).toBe(0o600);
  });

  it("returns null when missing or malformed", () => {
    const path = tempPath();
    expect(readConfig(path)).toBeNull();
    writeConfig(sample, path);
    writeFileSync(path, JSON.stringify({ baseUrl: 1 }));
    expect(readConfig(path)).toBeNull();
    writeFileSync(path, "not json");
    expect(readConfig(path)).toBeNull();
  });

  it("deleteConfig reports whether a file was removed", () => {
    const path = tempPath();
    writeConfig(sample, path);
    expect(deleteConfig(path)).toBe(true);
    expect(deleteConfig(path)).toBe(false);
  });

  it("secretBytes decodes both kinds", () => {
    expect(secretBytes(sample)?.length).toBe(20);
    const raw = new Uint8Array(32).fill(7);
    const passkey: McpConfig = { ...sample, kind: "passkey", secret: toBase64(raw) };
    expect(secretBytes(passkey)).toEqual(raw);
  });

  it("honors YAK_CONFIG", () => {
    vi.stubEnv("YAK_CONFIG", "/tmp/custom.json");
    expect(configPath()).toBe("/tmp/custom.json");
  });
});
