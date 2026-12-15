import { eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db/client";
import { envBlobs } from "@/lib/db/schema";
import { clientIp } from "@/lib/server/client-ip";
import { createEnvBlob, sqlTimestamp } from "@/lib/server/env-blobs";
import {
  createRateLimiter,
  hashAuthKey,
  parseSyncBody,
} from "@/lib/server/sync-guards";

// Any well-formed auth key can create a row, so a global cap on stored
// blobs and per-client budgets keep a stranger from filling the disk. The
// budgets live in memory: the server runs as a single process.
const MAX_ENV_ROWS = Number(process.env.YAK_MAX_ENVIRONMENTS) || 50;
const requestLimiter = createRateLimiter(60, 60_000);
const creationLimiter = createRateLimiter(5, 86_400_000);

function rateLimited(request: NextRequest): boolean {
  return !requestLimiter.allow(clientIp(request.headers.get("x-forwarded-for")), Date.now());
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
  const now = new Date();
  const current = db
    .select()
    .from(envBlobs)
    .where(eq(envBlobs.userHash, hash))
    .get();
  if (!current) {
    const client = clientIp(request.headers.get("x-forwarded-for"));
    if (!creationLimiter.allow(client, now.getTime())) {
      return NextResponse.json({ error: "too many requests" }, { status: 429 });
    }
    if (!createEnvBlob(db, { userHash: hash, blob: body.blob, now, maxRows: MAX_ENV_ROWS })) {
      return NextResponse.json({ error: "storage full" }, { status: 507 });
    }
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
    .set({ version, blob: body.blob, updatedAt: sqlTimestamp(now) })
    .where(eq(envBlobs.userHash, hash))
    .run();
  return NextResponse.json({ version });
}
