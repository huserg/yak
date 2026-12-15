import { describe, expect, it } from "vitest";
import { routeForHost } from "./host-routing";

const legacy = (path: string, search = "", enabled = true) =>
  routeForHost({ host: "todo.huser.network", path, search, enabled });

describe("routeForHost", () => {
  it("does nothing without YAK_REDIRECT", () => {
    expect(legacy("/projet", "", false)).toEqual({ type: "next" });
    expect(legacy("/", "", false)).toEqual({ type: "next" });
  });

  it("redirects legacy pages with query", () => {
    expect(legacy("/projet", "?p=1")).toEqual({
      type: "redirect",
      url: "https://yak.huser.network/projet?p=1",
      status: 307,
    });
  });

  it("rewrites the legacy root", () => {
    expect(legacy("/")).toEqual({ type: "rewrite", path: "/demenager" });
  });

  it("keeps api on the legacy host", () => {
    expect(legacy("/api/sync")).toEqual({ type: "next" });
  });

  it("keeps the other exempt paths", () => {
    for (const path of [
      "/.well-known/webauthn",
      "/demenager",
      "/_next/static/chunks/a.js",
      "/sw.js",
      "/manifest.webmanifest",
      "/icon.svg",
      "/favicon.ico",
    ]) {
      expect(legacy(path)).toEqual({ type: "next" });
    }
  });

  it("leaves the canonical host alone", () => {
    expect(
      routeForHost({ host: "yak.huser.network", path: "/projet", search: "", enabled: true }),
    ).toEqual({ type: "next" });
    expect(routeForHost({ host: null, path: "/", search: "", enabled: true })).toEqual({
      type: "next",
    });
  });

  it("ignores the port in host", () => {
    expect(
      routeForHost({ host: "todo.huser.network:443", path: "/x", search: "", enabled: true }),
    ).toEqual({ type: "redirect", url: "https://yak.huser.network/x", status: 307 });
  });
});
