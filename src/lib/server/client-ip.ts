// Client identity for per-IP limits, derived from X-Forwarded-For.
import ipaddr from "ipaddr.js";

// Published at https://www.cloudflare.com/ips/
const CLOUDFLARE_RANGES = [
  "173.245.48.0/20",
  "103.21.244.0/22",
  "103.22.200.0/22",
  "103.31.4.0/22",
  "141.101.64.0/18",
  "108.162.192.0/18",
  "190.93.240.0/20",
  "188.114.96.0/20",
  "197.234.240.0/22",
  "198.41.128.0/17",
  "162.158.0.0/15",
  "104.16.0.0/13",
  "104.24.0.0/14",
  "172.64.0.0/13",
  "131.0.72.0/22",
  "2400:cb00::/32",
  "2606:4700::/32",
  "2803:f800::/32",
  "2405:b500::/32",
  "2405:8100::/32",
  "2a06:98c0::/29",
  "2c0f:f248::/32",
].map((cidr) => ipaddr.parseCIDR(cidr));

type Address = ipaddr.IPv4 | ipaddr.IPv6;

function isCloudflare(address: Address): boolean {
  return CLOUDFLARE_RANGES.some(
    ([range, bits]) => range.kind() === address.kind() && address.match(range, bits),
  );
}

// One IPv6 subscriber gets a whole /64, so it counts as one client.
function clientKey(address: Address): string {
  if (address.kind() === "ipv4") return address.toString();
  const prefix = (address as ipaddr.IPv6).parts
    .slice(0, 4)
    .map((part) => part.toString(16))
    .join(":");
  return `${prefix}::/64`;
}

/**
 * Reads X-Forwarded-For from the right: private hops are the instance's own
 * proxies, one Cloudflare edge hop is skipped, and the next entry is the
 * client. Anything further left was written by the client and is ignored.
 */
export function clientIp(headers: Headers): string {
  const hops = (headers.get("x-forwarded-for") ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => ipaddr.isValid(entry))
    .map((entry) => ipaddr.process(entry));
  let index = hops.length - 1;
  while (index > 0 && hops[index].range() !== "unicast") index -= 1;
  if (index < 0) return "unknown";
  if (index > 0 && isCloudflare(hops[index])) index -= 1;
  return clientKey(hops[index]);
}
