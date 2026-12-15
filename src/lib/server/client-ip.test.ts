import { describe, expect, test } from "vitest";
import { clientIp } from "./client-ip";

const CLOUDFLARE_EDGE = "162.158.1.1";

function ip(forwardedFor: string | null) {
  const headers = new Headers();
  if (forwardedFor !== null) headers.set("x-forwarded-for", forwardedFor);
  return clientIp(headers);
}

describe("clientIp", () => {
  test("ignores entries the client wrote before Cloudflare appended its address", () => {
    expect(ip(`9.9.9.9, 81.6.40.7, ${CLOUDFLARE_EDGE}`)).toBe("81.6.40.7");
  });

  test("keeps the direct peer when a request bypasses Cloudflare", () => {
    expect(ip(`${CLOUDFLARE_EDGE}, 81.6.40.7`)).toBe("81.6.40.7");
  });

  test("skips private proxy hops", () => {
    expect(ip(`9.9.9.9, 81.6.40.7, ${CLOUDFLARE_EDGE}, 10.0.0.2`)).toBe("81.6.40.7");
  });

  test("skips a single Cloudflare hop", () => {
    expect(ip(`9.9.9.9, 104.16.0.9, ${CLOUDFLARE_EDGE}`)).toBe("104.16.0.9");
  });

  test("keeps a private client when no public hop exists", () => {
    expect(ip("192.168.1.10")).toBe("192.168.1.10");
    expect(ip("192.168.1.10, 127.0.0.1")).toBe("192.168.1.10");
  });

  test("groups an IPv6 client by its /64", () => {
    expect(ip("2a02:1210:1:2:aaaa::1")).toBe("2a02:1210:1:2::/64");
    expect(ip("2a02:1210:1:2:bbbb::9")).toBe("2a02:1210:1:2::/64");
  });

  test("reads IPv4-mapped IPv6 as IPv4", () => {
    expect(ip("::ffff:81.6.40.7")).toBe("81.6.40.7");
  });

  test("skips Cloudflare IPv6 edges", () => {
    expect(ip("81.6.40.7, 2606:4700::1")).toBe("81.6.40.7");
  });

  test("ignores malformed entries and missing headers", () => {
    expect(ip("not-an-ip, 81.6.40.7")).toBe("81.6.40.7");
    expect(ip("garbage")).toBe("unknown");
    expect(ip(null)).toBe("unknown");
  });
});
