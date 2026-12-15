import { NextResponse, type NextRequest } from "next/server";
import { routeForHost } from "@/lib/host-routing";

export function proxy(request: NextRequest) {
  const route = routeForHost({
    host: request.headers.get("x-forwarded-host") ?? request.headers.get("host"),
    path: request.nextUrl.pathname,
    search: request.nextUrl.search,
    enabled: process.env.YAK_REDIRECT === "1",
  });
  if (route.type === "redirect") return NextResponse.redirect(route.url, route.status);
  if (route.type === "rewrite") {
    return NextResponse.rewrite(new URL(route.path, request.url));
  }
  return NextResponse.next();
}
