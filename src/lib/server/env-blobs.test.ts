import { beforeEach, describe, expect, test } from "vitest";
import { createDb, type DrizzleDb } from "@/lib/db/client";
import { envBlobs } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { createEnvBlob, readEnvBlob, sqlTimestamp } from "./env-blobs";

const NOW = new Date("2026-12-16T12:00:00Z");
const OLD = sqlTimestamp(new Date("2026-10-01T12:00:00Z"));

let db: DrizzleDb;

beforeEach(() => {
  db = createDb(":memory:");
});

function seed(userHash: string, version: number, updatedAt: string, accessedAt?: string) {
  db.insert(envBlobs).values({ userHash, version, blob: "x", updatedAt, accessedAt }).run();
}

function hashes() {
  return db
    .select({ userHash: envBlobs.userHash })
    .from(envBlobs)
    .all()
    .map((row) => row.userHash)
    .sort();
}

describe("createEnvBlob", () => {
  test("creates a row at version 1 below the cap", () => {
    expect(createEnvBlob(db, { userHash: "a", blob: "b", now: NOW, maxRows: 2 })).toBe(true);
    const row = db.select().from(envBlobs).get();
    expect(row).toMatchObject({ userHash: "a", version: 1, blob: "b" });
  });

  test("refuses when full of active environments", () => {
    seed("old-active", 4, OLD);
    seed("recent-new", 1, sqlTimestamp(NOW));
    expect(createEnvBlob(db, { userHash: "c", blob: "b", now: NOW, maxRows: 2 })).toBe(false);
    expect(hashes()).toEqual(["old-active", "recent-new"]);
  });

  test("reclaims stale never-updated environments when full", () => {
    seed("old-active", 4, OLD);
    seed("old-abandoned", 1, OLD);
    expect(createEnvBlob(db, { userHash: "c", blob: "b", now: NOW, maxRows: 2 })).toBe(true);
    expect(hashes()).toEqual(["c", "old-active"]);
  });

  test("keeps a never-updated environment that is still read", () => {
    seed("old-read", 1, OLD, sqlTimestamp(NOW));
    seed("old-active", 4, OLD);
    expect(createEnvBlob(db, { userHash: "c", blob: "b", now: NOW, maxRows: 2 })).toBe(false);
    expect(hashes()).toEqual(["old-active", "old-read"]);
  });

  test("leaves stale environments alone while there is room", () => {
    seed("old-abandoned", 1, OLD);
    expect(createEnvBlob(db, { userHash: "c", blob: "b", now: NOW, maxRows: 5 })).toBe(true);
    expect(hashes()).toEqual(["c", "old-abandoned"]);
  });
});

describe("readEnvBlob", () => {
  const accessedAt = () =>
    db.select().from(envBlobs).where(eq(envBlobs.userHash, "a")).get()?.accessedAt;

  test("records the first read", () => {
    seed("a", 3, OLD);
    expect(readEnvBlob(db, "a", NOW)?.version).toBe(3);
    expect(accessedAt()).toBe(sqlTimestamp(NOW));
  });

  test("refreshes the read time at most once a day", () => {
    const earlier = sqlTimestamp(new Date(NOW.getTime() - 3_600_000));
    seed("a", 3, OLD, earlier);
    readEnvBlob(db, "a", NOW);
    expect(accessedAt()).toBe(earlier);
  });

  test("returns undefined for an unknown environment", () => {
    expect(readEnvBlob(db, "missing", NOW)).toBeUndefined();
  });
});
