// One string an agent can carry in YAK_KEY: the manual key as is, or the
// passkey's PRF secret, which has no text form of its own.
import { fromBase64, parseKey } from "./crypto";
import type { EnvEntry } from "./registry";

const PASSKEY_PREFIX = "pk-";
const PRF_SECRET_BYTES = 32;

export function agentKey(entry: EnvEntry): string {
  if (entry.kind === "passkey" && entry.secretB64) {
    const url = entry.secretB64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    return `${PASSKEY_PREFIX}${url}`;
  }
  return entry.keyString ?? "";
}

export function parseAgentKey(
  text: string,
): { kind: "manual" | "passkey"; secret: Uint8Array } | null {
  const trimmed = text.trim();
  if (!trimmed.startsWith(PASSKEY_PREFIX)) {
    const secret = parseKey(trimmed);
    return secret ? { kind: "manual", secret } : null;
  }
  const body = trimmed.slice(PASSKEY_PREFIX.length);
  if (!/^[A-Za-z0-9_-]+$/.test(body)) return null;
  const b64 = body.replace(/-/g, "+").replace(/_/g, "/");
  const secret = fromBase64(b64.padEnd(Math.ceil(b64.length / 4) * 4, "="));
  // A passkey PRF output is 32 bytes: anything else is a truncated copy.
  return secret.length === PRF_SECRET_BYTES ? { kind: "passkey", secret } : null;
}

