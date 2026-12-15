// Hand-over of the remembered environments from todo.huser.network to
// yak.huser.network: browser storage is per origin, so the old origin posts
// its registry to the new one and never through a server.
import { LEGACY_ORIGIN } from "@/lib/hosts";
import type { EnvEntry } from "./registry";

export type MoveMessage = { type: "yak-move"; envs: EnvEntry[]; activeId: string | null };

function isEntry(value: unknown): value is EnvEntry {
  const e = value as Partial<EnvEntry> | null;
  return (
    typeof e?.id === "string" &&
    typeof e.label === "string" &&
    (typeof e.keyString === "string" || typeof e.secretB64 === "string")
  );
}

export function parseMoveMessage(origin: string, data: unknown): MoveMessage | null {
  if (origin !== LEGACY_ORIGIN) return null;
  const m = data as Partial<MoveMessage> | null;
  if (m?.type !== "yak-move" || !Array.isArray(m.envs) || !m.envs.every(isEntry)) return null;
  return {
    type: "yak-move",
    envs: m.envs,
    activeId: typeof m.activeId === "string" ? m.activeId : null,
  };
}

export function mergeRegistry(
  existing: EnvEntry[],
  incoming: EnvEntry[],
): { added: EnvEntry[]; idMap: Record<string, string> } {
  const added: EnvEntry[] = [];
  const idMap: Record<string, string> = {};
  for (const entry of incoming) {
    const same = [...existing, ...added].find(
      (e) =>
        (entry.keyString && e.keyString === entry.keyString) ||
        (entry.secretB64 && e.secretB64 === entry.secretB64),
    );
    if (same) {
      idMap[entry.id] = same.id;
    } else {
      added.push(entry);
      idMap[entry.id] = entry.id;
    }
  }
  return { added, idMap };
}
