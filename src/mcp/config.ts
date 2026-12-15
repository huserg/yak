import { chmodSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fromBase64, parseKey } from "@/lib/env/crypto";

// The secret has the full power of the environment key: the file stays 0600.
export type McpConfig = {
  baseUrl: string;
  envLabel: string;
  kind: "manual" | "passkey";
  secret: string;
};

export function configPath(): string {
  return process.env.YAK_CONFIG || join(homedir(), ".config", "yak", "config.json");
}

// Written by the CLI before the app was renamed Yak.
export function legacyConfigPath(): string {
  return join(homedir(), ".config", "pos-tracker", "mcp.json");
}

function isConfig(value: unknown): value is McpConfig {
  const v = value as Partial<McpConfig> | null;
  return (
    typeof v?.baseUrl === "string" &&
    typeof v.envLabel === "string" &&
    (v.kind === "manual" || v.kind === "passkey") &&
    typeof v.secret === "string"
  );
}

export function readConfig(path = configPath()): McpConfig | null {
  try {
    const value: unknown = JSON.parse(readFileSync(path, "utf8"));
    return isConfig(value) ? value : null;
  } catch {
    return null;
  }
}

export function writeConfig(config: McpConfig, path = configPath()): void {
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  writeFileSync(path, JSON.stringify(config, null, 2), { mode: 0o600 });
  chmodSync(path, 0o600);
}

export function deleteConfig(path = configPath()): boolean {
  try {
    rmSync(path);
    return true;
  } catch {
    return false;
  }
}

export function secretBytes(config: McpConfig): Uint8Array | null {
  if (config.kind === "manual") return parseKey(config.secret);
  try {
    return fromBase64(config.secret);
  } catch {
    return null;
  }
}
