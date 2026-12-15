import { NextResponse } from "next/server";
import { CANONICAL_ORIGIN } from "@/lib/hosts";

// WebAuthn Related Origin Requests: lets yak use passkeys made for todo.
export function GET() {
  return NextResponse.json({ origins: [CANONICAL_ORIGIN] });
}
