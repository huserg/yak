import { beforeEach, describe, expect, test } from "vitest";
import { createDb, type DrizzleDb } from "@/lib/db/client";
import { envBlobs } from "@/lib/db/schema";
import { createEnvBlob, sqlTimestamp } from "./env-blobs";

const NOW = new Date("2026-12-16T12:00:00Z");
const OLD = sqlTimestamp(new Date("2026-10-01T12:00:00Z"));

let db: DrizzleDb;

beforeEach(() => {
  db = createDb(":memory:");
});

function seed(userHash: string, version: number, updatedAt: string) {
  db.insert(envBlobs).values({ userHash, version, blob: "x", updatedAt }).run();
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

  test("leaves stale environments alone while there is room", () => {
    seed("old-abandoned", 1, OLD);
    expect(createEnvBlob(db, { userHash: "c", blob: "b", now: NOW, maxRows: 5 })).toBe(true);
    expect(hashes()).toEqual(["c", "old-abandoned"]);
  });
});
