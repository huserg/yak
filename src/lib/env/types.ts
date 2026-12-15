// Client-side environment document: the whole dataset of one environment,
// held in memory, persisted to IndexedDB and synced as an encrypted blob.

export type ProjectRec = {
  id: string;
  name: string;
  archived: boolean;
  sortOrder: number;
  updatedAt: number;
};

export type TaskPriority = "high" | "low";

export type TaskRec = {
  id: string;
  projectId: string;
  title: string;
  status: "todo" | "done";
  recurring?: boolean;
  // Absent means no priority.
  priority?: TaskPriority;
  // Local date YYYY-MM-DD, absent means none.
  deadline?: string;
  sortOrder: number;
  createdWeek: string;
  completedAt: string | null;
  createdAt: string;
  updatedAt: number;
};

export type MemoEntryRec = {
  id: string;
  projectId: string;
  title: string;
  archived: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: number;
};

export type MemoPointRec = {
  id: string;
  entryId: string;
  // null = root point; sub-points reference a root point (one level only).
  parentId: string | null;
  title: string;
  checked: boolean;
  archived: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: number;
};

export type TimeEntryRec = {
  id: string;
  date: string;
  minutes: number;
  projectId: string;
  label: string | null;
  reported: boolean;
  rawText: string;
  createdAt: string;
  updatedAt: number;
};

export type OffWeekRec = {
  id: string; // the week id itself, e.g. "2026-W33"
  updatedAt: number;
};

export type RunningTimerRec = {
  projectId: string;
  label: string | null;
  startedAt: number;
  // Pause support: when pausedAt is set the timer is paused; pausedTotal
  // accumulates completed pause durations in ms.
  pausedAt?: number | null;
  pausedTotal?: number;
  updatedAt: number;
};

export type UndoPayload =
  | { op: "insert"; store: "tasks" | "timeEntries"; row: TaskRec | TimeEntryRec }
  | {
      op: "restore";
      store: "tasks" | "timeEntries";
      id: string;
      before: Partial<TaskRec> | Partial<TimeEntryRec>;
    };

export type ActivityRec = {
  id: string;
  kind: "delete" | "update";
  summary: string;
  undo: UndoPayload;
  undone: boolean;
  createdAt: string;
  updatedAt: number;
};

export type StoreName =
  | "projects" | "tasks" | "timeEntries" | "offWeeks"
  | "memoEntries" | "memoPoints";

// Optional features; absent means enabled.
export type FeatureKey =
  | "timeTracking"
  | "timeOnDone"
  | "projectCreation"
  | "scrum"
  | "weekly"
  | "suivi";

export type EnvSettings = {
  timeMode: "external" | "internal";
  name: string;
  weeklyGoalMinutes?: number | null;
  features?: Partial<Record<FeatureKey, boolean>>;
  updatedAt: number;
};

export type EnvDoc = {
  schema: 1;
  projects: ProjectRec[];
  tasks: TaskRec[];
  timeEntries: TimeEntryRec[];
  offWeeks: OffWeekRec[];
  memoEntries: MemoEntryRec[];
  memoPoints: MemoPointRec[];
  runningTimer: RunningTimerRec | null;
  settings: EnvSettings;
  activity: ActivityRec[];
  tombstones: Record<StoreName, Record<string, number>>;
};

export function emptyDoc(): EnvDoc {
  return {
    schema: 1,
    projects: [],
    tasks: [],
    timeEntries: [],
    offWeeks: [],
    memoEntries: [],
    memoPoints: [],
    runningTimer: null,
    settings: { timeMode: "external", name: "", updatedAt: 0 },
    activity: [],
    tombstones: { projects: {}, tasks: {}, timeEntries: {}, offWeeks: {}, memoEntries: {}, memoPoints: {} },
  };
}

// Older documents (IndexedDB cache or server blobs) predate some stores;
// fill the gaps so every consumer can assume the full shape.
export function normalizeDoc(doc: EnvDoc): EnvDoc {
  const empty = emptyDoc();
  return {
    ...empty,
    ...doc,
    memoEntries: doc.memoEntries ?? [],
    memoPoints: doc.memoPoints ?? [],
    tombstones: { ...empty.tombstones, ...doc.tombstones },
  };
}

export function uid(): string {
  return crypto.randomUUID();
}

export function nowIso(): string {
  return new Date().toISOString().replace("T", " ").slice(0, 19);
}
