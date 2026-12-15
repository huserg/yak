import type { NextConfig } from "next";
import { version } from "./package.json";

// Next injects inline bootstrap scripts (and eval in dev), hence
// 'unsafe-inline'; connect-src 'self' is the real prize — an injected
// script could not exfiltrate the IndexedDB key material anywhere.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${
    process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""
  }`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  // Loopback only: the /lier page posts the environment secret to the local MCP login listener.
  "form-action 'self' http://127.0.0.1:*",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  output: "standalone",
  // The CalVer release stamp is shown in the UI and used to bust the service
  // worker cache, so a deploy can never keep serving the previous shell.
  env: { NEXT_PUBLIC_APP_VERSION: version },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          {
            key: "Link",
            value: '</.well-known/agent-skills/index.json>; rel="agent-skills"; type="application/json"',
          },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Microphone stays available to the app itself (dictation button).
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(self), geolocation=()",
          },
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
        ],
      },
    ];
  },
};

export default nextConfig;
