import { count, eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db/client";
import { envBlobs } from "@/lib/db/schema";
import {
  createRateLimiter,
  hashAuthKey,
  parseSyncBody,
} from "@/lib/server/sync-guards";

// Any well-formed auth key can create a row, so both knobs below exist to
// keep a stranger from filling the disk: a global cap on stored blobs and a
// per-IP request budget (in-memory — fine for the single pm2 process).
const MAX_ENV_ROWS = 50;
const limiter = createRateLimiter(60, 60_000);

function rateLimited(request: NextRequest): boolean {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  return !limiter.allow(ip, Date.now());
}

export async function GET(request: NextRequest) {
  if (rateLimited(request)) {
    return NextResponse.json({ error: "too many requests" }, { status: 429 });
  }
  const hash = hashAuthKey(request.headers.get("x-auth-key"));
  if (!hash) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const row = db.select().from(envBlobs).where(eq(envBlobs.userHash, hash)).get();
  if (!row) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ version: row.version, blob: row.blob });
}

export async function PUT(request: NextRequest) {
  if (rateLimited(request)) {
    return NextResponse.json({ error: "too many requests" }, { status: 429 });
  }
  const hash = hashAuthKey(request.headers.get("x-auth-key"));
  if (!hash) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }
  const body = parseSyncBody(raw);
  if (!body) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const now = new Date().toISOString().replace("T", " ").slice(0, 19);
  const current = db
    .select()
    .from(envBlobs)
    .where(eq(envBlobs.userHash, hash))
    .get();
  if (!current) {
    const total = db.select({ value: count() }).from(envBlobs).get();
    if ((total?.value ?? 0) >= MAX_ENV_ROWS) {
      return NextResponse.json({ error: "storage full" }, { status: 507 });
    }
    db.insert(envBlobs)
      .values({ userHash: hash, version: 1, blob: body.blob, updatedAt: now })
      .run();
    return NextResponse.json({ version: 1 });
  }
  if (current.version !== body.baseVersion) {
    return NextResponse.json(
      { version: current.version, blob: current.blob },
      { status: 409 },
    );
  }
  const version = current.version + 1;
  db.update(envBlobs)
    .set({ version, blob: body.blob, updatedAt: now })
    .where(eq(envBlobs.userHash, hash))
    .run();
  return NextResponse.json({ version });
}
