// Server-side guards for the sync endpoint: auth-key hashing, body
// validation and a small in-memory sliding-window rate limiter.
import { createHash } from "node:crypto";

export const MAX_BLOB_CHARS = 8_000_000;

// The auth key proves ownership of an environment; only its hash is stored.
export function hashAuthKey(authKey: string | null): string | null {
  if (!authKey || !/^[0-9a-f]{64}$/.test(authKey)) return null;
  return createHash("sha256").update(authKey).digest("hex");
}

export type SyncBody = { baseVersion: number; blob: string };

export function parseSyncBody(raw: unknown): SyncBody | null {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return null;
  const { baseVersion, blob } = raw as Record<string, unknown>;
  if (typeof baseVersion !== "number" || Number.isNaN(baseVersion)) return null;
  if (typeof blob !== "string" || blob.length > MAX_BLOB_CHARS) return null;
  return { baseVersion, blob };
}

export type RateLimiter = { allow(id: string, now: number): boolean };

// Past maxClients, the oldest windows are dropped so memory stays bounded.
export function createRateLimiter(
  limit: number,
  windowMs: number,
  maxClients = 10_000,
): RateLimiter {
  const windows = new Map<string, { start: number; count: number }>();
  return {
    allow(id, now) {
      const current = windows.get(id);
      if (!current || now - current.start >= windowMs) {
        windows.delete(id);
        if (windows.size >= maxClients) {
          for (const [key, value] of windows) {
            if (now - value.start >= windowMs) windows.delete(key);
          }
          for (const key of windows.keys()) {
            if (windows.size < maxClients) break;
            windows.delete(key);
          }
        }
        windows.set(id, { start: now, count: 1 });
        return true;
      }
      if (current.count >= limit) return false;
      current.count += 1;
      return true;
    },
  };
}
