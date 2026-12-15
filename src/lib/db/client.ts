import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import fs from "node:fs";
import path from "node:path";
import * as schema from "./schema";

export function createDb(dbPath: string) {
  if (dbPath !== ":memory:") {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const sqlite = new Database(dbPath);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("busy_timeout = 5000");
  const instance = drizzle(sqlite, { schema });
  const migrationsFolder = process.env.MIGRATIONS_PATH ?? "drizzle";
  try {
    migrate(instance, { migrationsFolder });
  } catch {
    // Parallel build workers can race on a fresh migration; the loser
    // retries once after the winner has recorded it in the journal.
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1000);
    migrate(instance, { migrationsFolder });
  }
  return instance;
}

export type DrizzleDb = ReturnType<typeof createDb>;

export const db = createDb(process.env.DATABASE_PATH ?? "data/pos-tracker.db");
