import { describe, expect, test } from "vitest";
import {
  MAX_BLOB_CHARS,
  createRateLimiter,
  hashAuthKey,
  parseSyncBody,
} from "./sync-guards";

describe("hashAuthKey", () => {
  test("hashes a valid 64-char lowercase hex key deterministically", () => {
    const key = "ab".repeat(32);
    const hash = hashAuthKey(key);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toBe(key);
    expect(hashAuthKey(key)).toBe(hash);
  });

  test("different keys yield different hashes", () => {
    expect(hashAuthKey("a".repeat(64))).not.toBe(hashAuthKey("b".repeat(64)));
  });

  test("rejects missing or malformed keys", () => {
    expect(hashAuthKey(null)).toBeNull();
    expect(hashAuthKey("")).toBeNull();
    expect(hashAuthKey("a".repeat(63))).toBeNull();
    expect(hashAuthKey("a".repeat(65))).toBeNull();
    expect(hashAuthKey("A".repeat(64))).toBeNull();
    expect(hashAuthKey("z".repeat(64))).toBeNull();
  });
});

describe("parseSyncBody", () => {
  test("accepts a well-formed body", () => {
    expect(parseSyncBody({ baseVersion: 3, blob: "abc" })).toEqual({
      baseVersion: 3,
      blob: "abc",
    });
  });

  test("rejects non-object payloads", () => {
    expect(parseSyncBody(null)).toBeNull();
    expect(parseSyncBody("blob")).toBeNull();
    expect(parseSyncBody(42)).toBeNull();
    expect(parseSyncBody([])).toBeNull();
  });

  test("rejects missing or mistyped fields", () => {
    expect(parseSyncBody({ blob: "abc" })).toBeNull();
    expect(parseSyncBody({ baseVersion: 1 })).toBeNull();
    expect(parseSyncBody({ baseVersion: "1", blob: "abc" })).toBeNull();
    expect(parseSyncBody({ baseVersion: 1, blob: 7 })).toBeNull();
    expect(parseSyncBody({ baseVersion: NaN, blob: "abc" })).toBeNull();
  });

  test("rejects a blob above the size cap", () => {
    const body = { baseVersion: 1, blob: "x".repeat(MAX_BLOB_CHARS + 1) };
    expect(parseSyncBody(body)).toBeNull();
    expect(
      parseSyncBody({ baseVersion: 1, blob: "x".repeat(MAX_BLOB_CHARS) }),
    ).not.toBeNull();
  });
});

describe("createRateLimiter", () => {
  test("drops the oldest clients past maxClients", () => {
    const limiter = createRateLimiter(1, 60_000, 2);
    expect(limiter.allow("ip1", 0)).toBe(true);
    expect(limiter.allow("ip2", 1)).toBe(true);
    expect(limiter.allow("ip3", 2)).toBe(true);
    expect(limiter.allow("ip2", 3)).toBe(false);
    expect(limiter.allow("ip1", 4)).toBe(true);
  });

  test("allows up to the limit within a window, then blocks", () => {
    const limiter = createRateLimiter(3, 60_000);
    expect(limiter.allow("ip1", 0)).toBe(true);
    expect(limiter.allow("ip1", 1_000)).toBe(true);
    expect(limiter.allow("ip1", 2_000)).toBe(true);
    expect(limiter.allow("ip1", 3_000)).toBe(false);
  });

  test("tracks identities independently", () => {
    const limiter = createRateLimiter(1, 60_000);
    expect(limiter.allow("ip1", 0)).toBe(true);
    expect(limiter.allow("ip2", 0)).toBe(true);
    expect(limiter.allow("ip1", 0)).toBe(false);
  });

  test("resets once the window has elapsed", () => {
    const limiter = createRateLimiter(1, 60_000);
    expect(limiter.allow("ip1", 0)).toBe(true);
    expect(limiter.allow("ip1", 59_999)).toBe(false);
    expect(limiter.allow("ip1", 60_000)).toBe(true);
  });
});
