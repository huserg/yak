import type { NextRequest } from "next/server";
import { publicOrigin, skillMarkdown } from "@/lib/agent/skill";

export function GET(request: NextRequest) {
  return new Response(skillMarkdown(publicOrigin(request.headers)), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
