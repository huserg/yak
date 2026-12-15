// Last-write-wins merge of two environment documents, per record, with
// tombstones for deletions. Used when a sync push conflicts (two devices).
import {
  emptyDoc,
  type ActivityRec,
  type EnvDoc,
  type StoreName,
} from "./types";

type Rec = { id: string; updatedAt: number };

function mergeStore<T extends Rec>(
  a: T[],
  b: T[],
  tombsA: Record<string, number>,
  tombsB: Record<string, number>,
): { rows: T[]; tombs: Record<string, number> } {
  const byId = new Map<string, T>();
  for (const row of [...a, ...b]) {
    const existing = byId.get(row.id);
    if (!existing || row.updatedAt > existing.updatedAt) byId.set(row.id, row);
  }
  const tombs: Record<string, number> = {};
  for (const [id, at] of [...Object.entries(tombsA), ...Object.entries(tombsB)]) {
    if (!(id in tombs) || at > tombs[id]) tombs[id] = at;
  }
  const rows: T[] = [];
  for (const [id, row] of byId) {
    const deletedAt = tombs[id];
    if (deletedAt !== undefined) {
      if (row.updatedAt > deletedAt) {
        delete tombs[id];
        rows.push(row);
      }
    } else {
      rows.push(row);
    }
  }
  return { rows, tombs };
}

export function mergeDocs(a: EnvDoc, b: EnvDoc): EnvDoc {
  const merged = emptyDoc();
  const stores: StoreName[] = [
    "projects", "tasks", "timeEntries", "offWeeks", "memoEntries", "memoPoints",
  ];
  for (const store of stores) {
    const { rows, tombs } = mergeStore(
      a[store] as Rec[],
      b[store] as Rec[],
      a.tombstones[store],
      b.tombstones[store],
    );
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (merged as any)[store] = rows;
    merged.tombstones[store] = tombs;
  }
  merged.settings =
    a.settings.updatedAt >= b.settings.updatedAt ? a.settings : b.settings;
  const timerA = a.runningTimer;
  const timerB = b.runningTimer;
  merged.runningTimer =
    (timerA?.updatedAt ?? -1) >= (timerB?.updatedAt ?? -1) ? timerA : timerB;
  // Activity: union by id, freshest wins, newest first, capped.
  const activity = new Map<string, ActivityRec>();
  for (const entry of [...a.activity, ...b.activity]) {
    const existing = activity.get(entry.id);
    if (!existing || entry.updatedAt > existing.updatedAt) {
      activity.set(entry.id, entry);
    }
  }
  merged.activity = [...activity.values()]
    .sort((x, y) => y.createdAt.localeCompare(x.createdAt))
    .slice(0, 200);
  return merged;
}
