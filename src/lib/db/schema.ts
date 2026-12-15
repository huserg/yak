import { sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

// Encrypted environment blobs: the server only ever sees ciphertext.
// user_hash = sha256 of the HKDF-derived auth key.
export const envBlobs = sqliteTable("env_blobs", {
  userHash: text("user_hash").primaryKey(),
  version: integer("version").notNull().default(0),
  blob: text("blob").notNull(),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
  // Last read, refreshed at most daily; null until the first read.
  accessedAt: text("accessed_at"),
});
