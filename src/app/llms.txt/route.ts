import type { NextRequest } from "next/server";
import { llmsText, publicOrigin } from "@/lib/agent/skill";

export function GET(request: NextRequest) {
  return new Response(llmsText(publicOrigin(request.headers)), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
