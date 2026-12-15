import { and, count, eq, isNull, lt, or } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { envBlobs } from "@/lib/db/schema";

export const STALE_AFTER_DAYS = 30;

export function sqlTimestamp(date: Date): string {
  return date.toISOString().replace("T", " ").slice(0, 19);
}

function daysBefore(date: Date, days: number): string {
  return sqlTimestamp(new Date(date.getTime() - days * 86_400_000));
}

/** Reads an environment and records the read, at most once a day. */
export function readEnvBlob(db: DrizzleDb, userHash: string, now: Date) {
  const row = db.select().from(envBlobs).where(eq(envBlobs.userHash, userHash)).get();
  if (row && (!row.accessedAt || row.accessedAt < daysBefore(now, 1))) {
    db.update(envBlobs)
      .set({ accessedAt: sqlTimestamp(now) })
      .where(eq(envBlobs.userHash, userHash))
      .run();
  }
  return row;
}

/**
 * Creates an environment row unless the instance holds `maxRows` already.
 * A full instance first drops environments never written after their
 * creation push and neither read nor written for STALE_AFTER_DAYS: their
 * browser still holds the data and pushes it again on next open.
 */
export function createEnvBlob(
  db: DrizzleDb,
  input: { userHash: string; blob: string; now: Date; maxRows: number },
): boolean {
  const total = () => db.select({ value: count() }).from(envBlobs).get()?.value ?? 0;
  if (total() >= input.maxRows) {
    const staleBefore = daysBefore(input.now, STALE_AFTER_DAYS);
    db.delete(envBlobs)
      .where(
        and(
          eq(envBlobs.version, 1),
          lt(envBlobs.updatedAt, staleBefore),
          or(isNull(envBlobs.accessedAt), lt(envBlobs.accessedAt, staleBefore)),
        ),
      )
      .run();
    if (total() >= input.maxRows) return false;
  }
  db.insert(envBlobs)
    .values({
      userHash: input.userHash,
      version: 1,
      blob: input.blob,
      updatedAt: sqlTimestamp(input.now),
    })
    .run();
  return true;
}
