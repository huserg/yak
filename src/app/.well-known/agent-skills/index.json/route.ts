import { NextResponse, type NextRequest } from "next/server";
import { publicOrigin, skillIndex } from "@/lib/agent/skill";

export function GET(request: NextRequest) {
  return NextResponse.json(skillIndex(publicOrigin(request.headers)), {
    headers: { "Access-Control-Allow-Origin": "*" },
  });
}
