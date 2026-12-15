import { CANONICAL_ORIGIN, LEGACY_ORIGIN } from "./hosts";

export type HostRoute =
  | { type: "next" }
  | { type: "rewrite"; path: string }
  | { type: "redirect"; url: string; status: 307 };

const LEGACY_HOST = new URL(LEGACY_ORIGIN).hostname;

// Linked MCP clients, the WebAuthn related-origins file and the move-out
// page must keep answering on the legacy host, with the assets they load.
const KEPT_PREFIXES = ["/api/", "/_next/", "/.well-known/webauthn", "/demenager"];
const KEPT_FILES = ["/sw.js", "/manifest.webmanifest", "/icon.svg", "/favicon.ico"];

export function routeForHost(input: {
  host: string | null;
  path: string;
  search: string;
  enabled: boolean;
}): HostRoute {
  const hostname = input.host?.split(":")[0];
  if (!input.enabled || hostname !== LEGACY_HOST) return { type: "next" };
  // The root reads the browser's registry, which a server redirect cannot.
  if (input.path === "/") return { type: "rewrite", path: "/demenager" };
  if (KEPT_FILES.includes(input.path) || KEPT_PREFIXES.some((p) => input.path.startsWith(p))) {
    return { type: "next" };
  }
  // Temporary, not 308: browsers cache permanent redirects, which would make
  // turning YAK_REDIRECT off ineffective for users who already got one.
  return { type: "redirect", url: `${CANONICAL_ORIGIN}${input.path}${input.search}`, status: 307 };
}
