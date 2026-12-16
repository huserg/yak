// Query of the /link page, opened from the local MCP login command.
export function parseLinkParams(
  search: URLSearchParams,
): { port: number; state: string } | null {
  const rawPort = search.get("port") ?? "";
  const port = Number(rawPort);
  const state = search.get("state") ?? "";
  if (!/^\d+$/.test(rawPort) || port < 1024 || port > 65535) return null;
  if (!/^[0-9a-f]{64}$/.test(state)) return null;
  return { port, state };
}

// Shown by both the login command and the /link page so the user can check
// the link was started by them before handing over the secret.
export function linkCode(state: string): string {
  const head = state.slice(0, 6).toUpperCase();
  return `${head.slice(0, 3)}-${head.slice(3)}`;
}
