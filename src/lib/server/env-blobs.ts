import { and, count, eq, lt } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { envBlobs } from "@/lib/db/schema";

export const STALE_AFTER_DAYS = 30;

export function sqlTimestamp(date: Date): string {
  return date.toISOString().replace("T", " ").slice(0, 19);
}

/**
 * Creates an environment row unless the instance holds `maxRows` already.
 * A full instance first drops environments never written after their
 * creation push and idle for STALE_AFTER_DAYS: their browser still holds the
 * data and pushes it again on next open.
 */
export function createEnvBlob(
  db: DrizzleDb,
  input: { userHash: string; blob: string; now: Date; maxRows: number },
): boolean {
  const total = () => db.select({ value: count() }).from(envBlobs).get()?.value ?? 0;
  if (total() >= input.maxRows) {
    const staleBefore = new Date(input.now.getTime() - STALE_AFTER_DAYS * 86_400_000);
    db.delete(envBlobs)
      .where(and(eq(envBlobs.version, 1), lt(envBlobs.updatedAt, sqlTimestamp(staleBefore))))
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
