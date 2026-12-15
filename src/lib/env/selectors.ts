// Pure read views over an EnvDoc — the client-side port of the old
// server-side queries.
import { addWeeks, isoWeekId, weekDates } from "@/lib/week";
import type {
  ActivityRec,
  EnvDoc,
  FeatureKey,
  MemoEntryRec,
  MemoPointRec,
  ProjectRec,
  TaskRec,
  TimeEntryRec,
} from "./types";

function activeProjectsOrdered(doc: EnvDoc): ProjectRec[] {
  return doc.projects
    .filter((p) => !p.archived)
    .sort(
      (a, b) =>
        a.sortOrder - b.sortOrder ||
        a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
    );
}

export function knownProjects(doc: EnvDoc): string[] {
  return activeProjectsOrdered(doc).map((p) => p.name);
}

export function allProjects(
  doc: EnvDoc,
): { id: string; name: string; archived: boolean }[] {
  return [...doc.projects]
    .sort(
      (a, b) =>
        Number(a.archived) - Number(b.archived) ||
        a.sortOrder - b.sortOrder ||
        a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
    )
    .map((p) => ({ id: p.id, name: p.name, archived: p.archived }));
}

export function projectById(doc: EnvDoc, id: string): ProjectRec | undefined {
  return doc.projects.find((p) => p.id === id);
}

export type ProjectLinkedCounts = {
  tasks: number;
  timeEntries: number;
  memoEntries: number;
  memoPoints: number;
};

// What a project deletion would take with it — shown in the confirmation.
export function projectLinkedCounts(
  doc: EnvDoc,
  projectId: string,
): ProjectLinkedCounts {
  const memoIds = new Set(
    doc.memoEntries.filter((e) => e.projectId === projectId).map((e) => e.id),
  );
  return {
    tasks: doc.tasks.filter((t) => t.projectId === projectId).length,
    timeEntries: doc.timeEntries.filter((e) => e.projectId === projectId)
      .length,
    memoEntries: memoIds.size,
    memoPoints: doc.memoPoints.filter((p) => memoIds.has(p.entryId)).length,
  };
}

// A feature is on unless explicitly disabled in settings.
export function featureEnabled(doc: EnvDoc, key: FeatureKey): boolean {
  return doc.settings.features?.[key] !== false;
}

export function findProjectByName(
  doc: EnvDoc,
  name: string,
): ProjectRec | undefined {
  const lower = name.trim().toLowerCase();
  return doc.projects.find((p) => p.name.toLowerCase() === lower);
}

export type TaskView = TaskRec & { projectName: string };

export function tasksForWeek(doc: EnvDoc, weekId: string): TaskView[] {
  const dates = weekDates(weekId);
  const weekStartDay = dates[0];
  const weekEndBound = `${dates[6]} 23:59:59`;
  const projects = activeProjectsOrdered(doc);
  const rows: TaskView[] = [];
  for (const project of projects) {
    const tasks = doc.tasks
      .filter((t) => t.projectId === project.id)
      .filter((t) =>
        t.status === "todo"
          ? t.createdWeek <= weekId
          : t.completedAt !== null &&
            t.completedAt >= weekStartDay &&
            t.completedAt <= weekEndBound,
      )
      .sort(
        (a, b) =>
          a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt),
      );
    for (const task of tasks) rows.push({ ...task, projectName: project.name });
  }
  return rows;
}

// Every task with a deadline (open or done) in active projects, for the
// deadline calendar, which navigates freely beyond the viewed week.
export function tasksWithDeadline(doc: EnvDoc): TaskView[] {
  const names = new Map(
    activeProjectsOrdered(doc).map((p) => [p.id, p.name]),
  );
  return doc.tasks
    .filter((t) => t.deadline && names.has(t.projectId))
    .map((t) => ({ ...t, projectName: names.get(t.projectId)! }));
}

export type EntryView = TimeEntryRec & { projectName: string };

function withProjectName(doc: EnvDoc, entries: TimeEntryRec[]): EntryView[] {
  return entries.map((e) => ({
    ...e,
    projectName: projectById(doc, e.projectId)?.name ?? "?",
  }));
}

export function timeEntriesForWeek(doc: EnvDoc, weekId: string): EntryView[] {
  const dates = new Set(weekDates(weekId));
  return withProjectName(
    doc,
    doc.timeEntries
      .filter((e) => dates.has(e.date))
      .sort(
        (a, b) =>
          a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt),
      ),
  );
}

function byDateThenCreation(a: TimeEntryRec, b: TimeEntryRec): number {
  return (
    a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt)
  );
}

export function unreportedEntries(doc: EnvDoc): EntryView[] {
  return withProjectName(
    doc,
    doc.timeEntries.filter((e) => !e.reported).sort(byDateThenCreation),
  );
}

// Already reported entries, kept around so a mis-click can be undone. Bounded
// by sinceDate to avoid rendering the whole history.
export function reportedEntries(doc: EnvDoc, sinceDate: string): EntryView[] {
  return withProjectName(
    doc,
    doc.timeEntries
      .filter((e) => e.reported && e.date >= sinceDate)
      .sort(byDateThenCreation),
  );
}

export function minutesByProject(
  doc: EnvDoc,
  weekId: string,
): { projectName: string; minutes: number }[] {
  const dates = new Set(weekDates(weekId));
  const sums = new Map<string, number>();
  for (const entry of doc.timeEntries) {
    if (!dates.has(entry.date)) continue;
    const name = projectById(doc, entry.projectId)?.name ?? "?";
    sums.set(name, (sums.get(name) ?? 0) + entry.minutes);
  }
  return [...sums.entries()]
    .map(([projectName, minutes]) => ({ projectName, minutes }))
    .sort((a, b) =>
      a.projectName.localeCompare(b.projectName, undefined, {
        sensitivity: "base",
      }),
    );
}

export function offWeeksSet(doc: EnvDoc): Set<string> {
  return new Set(doc.offWeeks.map((w) => w.id));
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

export type WeekBucket<T> = { weekId: string; items: T[] };

// Buckets items by the ISO week of their date, newest week first. Items keep
// their incoming order inside a bucket, so callers sort before grouping.
export function groupByWeek<T>(
  items: T[],
  dateOf: (item: T) => string,
): WeekBucket<T>[] {
  const buckets = new Map<string, T[]>();
  for (const item of items) {
    const weekId = isoWeekId(
      new Date(`${dateOf(item).slice(0, 10)}T12:00:00`),
    );
    const list = buckets.get(weekId);
    if (list) list.push(item);
    else buckets.set(weekId, [item]);
  }
  return [...buckets.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([weekId, items]) => ({ weekId, items }));
}

const byManualOrder = (a: TaskRec, b: TaskRec) =>
  a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt);
const byCompletionDesc = (a: TaskRec, b: TaskRec) =>
  (b.completedAt ?? "").localeCompare(a.completedAt ?? "");
const byDateDesc = (a: TimeEntryRec, b: TimeEntryRec) =>
  b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);

export type ProjectWorkspace = {
  project: ProjectRec;
  openTasks: TaskView[];
  doneTasks: TaskView[];
  timeEntries: EntryView[];
  totals: { openTasks: number; memoEntries: number; minutes: number };
};

// Everything attached to one project, for the project page.
export function projectWorkspace(
  doc: EnvDoc,
  projectId: string,
): ProjectWorkspace | null {
  const project = projectById(doc, projectId);
  if (!project) return null;
  const tasks: TaskView[] = doc.tasks
    .filter((t) => t.projectId === projectId)
    .map((t) => ({ ...t, projectName: project.name }));
  const openTasks = tasks.filter((t) => t.status === "todo").sort(byManualOrder);
  const doneTasks = tasks
    .filter((t) => t.status === "done")
    .sort(byCompletionDesc);
  const timeEntries = withProjectName(
    doc,
    doc.timeEntries.filter((e) => e.projectId === projectId).sort(byDateDesc),
  );
  return {
    project,
    openTasks,
    doneTasks,
    timeEntries,
    totals: {
      openTasks: openTasks.length,
      memoEntries: doc.memoEntries.filter(
        (e) => e.projectId === projectId && !e.archived,
      ).length,
      minutes: timeEntries.reduce((sum, e) => sum + e.minutes, 0),
    },
  };
}

export type GroupedSearch = {
  tasks: TaskView[];
  memoEntries: MemoEntryView[];
  timeEntries: EntryView[];
};

// Text search over tasks, memo entries (title or any point) and time entries.
// Open tasks first, then done by completion desc; entries newest first.
export function searchGrouped(doc: EnvDoc, query: string): GroupedSearch {
  const q = normalize(query.trim());
  if (q.length < 2) return { tasks: [], memoEntries: [], timeEntries: [] };
  const nameOf = (id: string) => projectById(doc, id)?.name ?? "?";
  const hit = (text: string) => normalize(text).includes(q);

  const tasks: TaskView[] = doc.tasks
    .filter((t) => hit(`${t.title} ${nameOf(t.projectId)}`))
    .map((t) => ({ ...t, projectName: nameOf(t.projectId) }));
  const open = tasks.filter((t) => t.status === "todo").sort(byManualOrder);
  const done = tasks.filter((t) => t.status === "done").sort(byCompletionDesc);

  const memos = memoEntries(doc, null).entries.filter(
    (e) =>
      hit(`${e.title} ${e.projectName}`) ||
      e.points.some(
        (p) => hit(p.title) || p.children.some((c) => hit(c.title)),
      ),
  );

  const timeEntries = withProjectName(
    doc,
    doc.timeEntries
      .filter((e) => hit(`${e.rawText} ${nameOf(e.projectId)} ${e.label ?? ""}`))
      .sort(byDateDesc),
  );
  return { tasks: [...open, ...done], memoEntries: memos, timeEntries };
}

export type SearchResult =
  | { kind: "task"; id: string; title: string; projectName: string; createdWeek: string; done: boolean }
  | { kind: "memo"; id: string; title: string; projectId: string; projectName: string }
  | { kind: "entry"; id: string; rawText: string; projectName: string; date: string; minutes: number };

// Flat, capped view of searchGrouped for the search sheet.
export function searchDoc(doc: EnvDoc, query: string, limit = 20): SearchResult[] {
  const grouped = searchGrouped(doc, query);
  const results: SearchResult[] = [
    ...grouped.tasks.map(
      (t): SearchResult => ({
        kind: "task",
        id: t.id,
        title: t.title,
        projectName: t.projectName,
        createdWeek: t.createdWeek,
        done: t.status === "done",
      }),
    ),
    ...grouped.memoEntries.map(
      (m): SearchResult => ({
        kind: "memo",
        id: m.id,
        title: m.title,
        projectId: m.projectId,
        projectName: m.projectName,
      }),
    ),
    ...grouped.timeEntries.map(
      (e): SearchResult => ({
        kind: "entry",
        id: e.id,
        rawText: e.rawText,
        projectName: e.projectName,
        date: e.date,
        minutes: e.minutes,
      }),
    ),
  ];
  return results.slice(0, limit);
}

// Total minutes per week over the n weeks ending at endWeek (inclusive).
export function weeklyTrend(
  doc: EnvDoc,
  endWeek: string,
  n: number,
): { weekId: string; minutes: number }[] {
  const weeks = Array.from({ length: n }, (_, i) =>
    addWeeks(endWeek, i - (n - 1)),
  );
  return weeks.map((weekId) => {
    const dates = new Set(weekDates(weekId));
    const minutes = doc.timeEntries
      .filter((e) => dates.has(e.date))
      .reduce((sum, e) => sum + e.minutes, 0);
    return { weekId, minutes };
  });
}

export function listActivity(doc: EnvDoc, limit: number): ActivityRec[] {
  return [...doc.activity]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit);
}

export type MemoPointView = MemoPointRec & { children: MemoPointRec[] };
export type MemoEntryView = MemoEntryRec & {
  projectName: string;
  points: MemoPointView[];
  archivedPoints: MemoPointRec[];
};

// One project's entries (top sortOrder, then createdAt desc), or every active
// project's when projectId is null — the suivi screen's global view, where
// sortOrder means nothing across projects so entries come newest first.
// Points keep insertion order with one nesting level; archived listed apart.
export function memoEntries(
  doc: EnvDoc,
  projectId: string | null,
): { entries: MemoEntryView[]; archivedEntries: MemoEntryView[] } {
  const byOrder = (a: { sortOrder: number }, b: { sortOrder: number }) =>
    a.sortOrder - b.sortOrder;
  const nameOf = (id: string) => projectById(doc, id)?.name ?? "?";
  const activeIds = new Set(activeProjectsOrdered(doc).map((p) => p.id));
  const selected = doc.memoEntries.filter((e) =>
    projectId ? e.projectId === projectId : activeIds.has(e.projectId),
  );
  const views = selected
    .sort((a, b) =>
      projectId
        ? byOrder(a, b) || b.createdAt.localeCompare(a.createdAt)
        : b.createdAt.localeCompare(a.createdAt) ||
          nameOf(a.projectId).localeCompare(nameOf(b.projectId), undefined, {
            sensitivity: "base",
          }) ||
          a.title.localeCompare(b.title),
    )
    .map((entry) => {
      const points = doc.memoPoints
        .filter((p) => p.entryId === entry.id)
        .sort(byOrder);
      const active = points.filter((p) => !p.archived);
      // A point whose parent is deleted or archived matches no branch below;
      // self-heal it into a root so it stays visible and manageable instead
      // of vanishing (see finding 2, orphan points from concurrent edits).
      const roots = new Set(
        active.filter((p) => p.parentId === null).map((p) => p.id),
      );
      return {
        ...entry,
        projectName: nameOf(entry.projectId),
        points: active
          .filter((p) => p.parentId === null || !roots.has(p.parentId))
          .map((root) => ({
            ...root,
            children: active.filter((p) => p.parentId === root.id),
          })),
        archivedPoints: points.filter((p) => p.archived),
      };
    });
  return {
    entries: views.filter((e) => !e.archived),
    archivedEntries: views.filter((e) => e.archived),
  };
}
