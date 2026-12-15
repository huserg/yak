// Thin client for the encrypted blob endpoints.

// A hung server must fail the call: the MCP queues tool calls behind it.
const TIMEOUT_MS = 15_000;

export type PullResult =
  | { status: "ok"; version: number; blob: string }
  | { status: "empty" }
  | { status: "error" };

export async function pullBlob(authKey: string, baseUrl = ""): Promise<PullResult> {
  try {
    const response = await fetch(`${baseUrl}/api/sync`, {
      headers: { "x-auth-key": authKey },
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.status === 404) return { status: "empty" };
    if (!response.ok) return { status: "error" };
    const data = (await response.json()) as { version: number; blob: string };
    return { status: "ok", ...data };
  } catch {
    return { status: "error" };
  }
}

export type PushResult =
  | { status: "ok"; version: number }
  | { status: "conflict"; version: number; blob: string }
  | { status: "error" };

export async function pushBlob(
  authKey: string,
  baseVersion: number,
  blob: string,
  baseUrl = "",
): Promise<PushResult> {
  try {
    const response = await fetch(`${baseUrl}/api/sync`, {
      method: "PUT",
      headers: { "x-auth-key": authKey, "content-type": "application/json" },
      body: JSON.stringify({ baseVersion, blob }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.status === 409) {
      const data = (await response.json()) as { version: number; blob: string };
      return { status: "conflict", ...data };
    }
    if (!response.ok) return { status: "error" };
    const data = (await response.json()) as { version: number };
    return { status: "ok", version: data.version };
  } catch {
    return { status: "error" };
  }
}
