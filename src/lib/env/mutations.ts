// Pure mutations over an EnvDoc. Every function returns a new document;
// `now` is injectable for tests. Business rules ported from the server
// actions of v0.7 (top insert, activity log with undo snapshots, 5-minute
// timer rounding, archived project reactivation, tombstoned deletions).
import { formatMinutes } from "@/lib/format";
import { weekStart } from "@/lib/week";
import { roundTimerMinutes } from "@/lib/labels";
import { isParseError, parseTimeLine, parseTimeText } from "@/lib/parser";
import { findProjectByName, projectById } from "./selectors";
import {
  emptyDoc,
  nowIso,
  uid,
  type ActivityRec,
  type EnvDoc,
  type FeatureKey,
  type TaskPriority,
  type TaskRec,
  type TimeEntryRec,
  type UndoPayload,
} from "./types";

const ACTIVITY_CAP = 200;

function weekIdStart(weekId: string): string {
  return weekStart(weekId).toISOString().slice(0, 10);
}

function clone(doc: EnvDoc): EnvDoc {
  return structuredClone(doc);
}

function isoAt(now: number): string {
  return new Date(now).toISOString().replace("T", " ").slice(0, 19);
}

function log(
  doc: EnvDoc,
  kind: "delete" | "update",
  summary: string,
  undo: UndoPayload,
  now: number,
): void {
  const entry: ActivityRec = {
    id: uid(),
    kind,
    summary,
    undo,
    undone: false,
    createdAt: isoAt(now),
    updatedAt: now,
  };
  doc.activity = [entry, ...doc.activity].slice(0, ACTIVITY_CAP);
}

function ensureProject(doc: EnvDoc, name: string, now: number): string {
  const existing = findProjectByName(doc, name);
  if (existing) {
    if (existing.archived) {
      existing.archived = false;
      existing.updatedAt = now;
    }
    return existing.id;
  }
  const id = uid();
  doc.projects.push({
    id,
    name: name.trim(),
    archived: false,
    sortOrder: Math.max(0, ...doc.projects.map((p) => p.sortOrder + 1)),
    updatedAt: now,
  });
  return id;
}

function taskLabel(doc: EnvDoc, task: TaskRec): string {
  return `${projectById(doc, task.projectId)?.name ?? "?"} — ${task.title}`;
}

function topSortOrder(doc: EnvDoc, projectId: string): number {
  const orders = doc.tasks
    .filter((t) => t.projectId === projectId)
    .map((t) => t.sortOrder);
  return (orders.length ? Math.min(...orders) : 1) - 1;
}

// --- tasks ---------------------------------------------------------------

export function addTaskStructured(
  doc: EnvDoc,
  weekId: string,
  project: string,
  title: string,
  now = Date.now(),
  recurring = false,
  priority?: TaskPriority,
  deadline?: string,
): { doc: EnvDoc; error?: string; taskId?: string } {
  const cleanTitle = title.trim();
  const cleanProject = project.trim();
  if (!cleanTitle || !cleanProject) {
    return { doc, error: "titre et projet requis" };
  }
  const next = clone(doc);
  const projectId = ensureProject(next, cleanProject, now);
  const taskId = uid();
  next.tasks.push({
    id: taskId,
    projectId,
    title: cleanTitle,
    status: "todo",
    recurring,
    priority,
    deadline,
    sortOrder: topSortOrder(next, projectId),
    createdWeek: weekId,
    completedAt: null,
    createdAt: isoAt(now),
    updatedAt: now,
  });
  return { doc: next, taskId };
}

export function toggleRecurring(
  doc: EnvDoc,
  id: string,
  now = Date.now(),
): EnvDoc {
  const next = clone(doc);
  const task = next.tasks.find((t) => t.id === id);
  if (!task) return doc;
  task.recurring = !task.recurring;
  task.updatedAt = now;
  return next;
}

// Direct write used by the delayed priority commit: the row cycles locally
// while the user clicks, then lands the final value here in one mutation.
export function setTaskPriority(
  doc: EnvDoc,
  id: string,
  priority: TaskPriority | undefined,
  now = Date.now(),
): EnvDoc {
  const next = clone(doc);
  const task = next.tasks.find((t) => t.id === id);
  if (!task) return doc;
  task.priority = priority;
  task.updatedAt = now;
  return next;
}

export function setTaskDeadline(
  doc: EnvDoc,
  id: string,
  deadline: string | undefined,
  now = Date.now(),
): EnvDoc {
  const next = clone(doc);
  const task = next.tasks.find((t) => t.id === id);
  if (!task) return doc;
  task.deadline = deadline;
  task.updatedAt = now;
  return next;
}

// Weekly recurrence: a recurring task completed in a past week spawns a
// fresh todo copy for the viewed week; the completed one keeps history.
export function ensureRecurring(
  doc: EnvDoc,
  weekId: string,
  now = Date.now(),
): EnvDoc {
  const due = doc.tasks.filter(
    (t) =>
      t.recurring &&
      t.status === "done" &&
      t.completedAt !== null &&
      t.completedAt.slice(0, 10) < weekIdStart(weekId),
  );
  if (due.length === 0) return doc;
  const next = clone(doc);
  for (const stale of due) {
    const task = next.tasks.find((t) => t.id === stale.id)!;
    task.recurring = false;
    task.updatedAt = now;
    next.tasks.push({
      ...task,
      id: uid(),
      status: "todo",
      recurring: true,
      // The old deadline belonged to the completed occurrence.
      deadline: undefined,
      sortOrder: topSortOrder(next, task.projectId),
      createdWeek: weekId,
      completedAt: null,
      createdAt: isoAt(now),
      updatedAt: now,
    });
  }
  return next;
}

export function renameTask(
  doc: EnvDoc,
  id: string,
  title: string,
  now = Date.now(),
): { doc: EnvDoc; error?: string } {
  const trimmed = title.trim();
  if (!trimmed) return { doc, error: "titre requis" };
  const next = clone(doc);
  const task = next.tasks.find((t) => t.id === id);
  if (!task) return { doc, error: "tâche introuvable" };
  const before = task.title;
  task.title = trimmed;
  task.updatedAt = now;
  log(
    next,
    "update",
    `Tâche renommée : « ${before} » → « ${trimmed} »`,
    { op: "restore", store: "tasks", id, before: { title: before } },
    now,
  );
  return { doc: next };
}

export function toggleTask(doc: EnvDoc, id: string, now = Date.now()): EnvDoc {
  const next = clone(doc);
  const task = next.tasks.find((t) => t.id === id);
  if (!task) return doc;
  const markingDone = task.status === "todo";
  const before = { status: task.status, completedAt: task.completedAt };
  task.status = markingDone ? "done" : "todo";
  task.completedAt = markingDone ? isoAt(now) : null;
  task.updatedAt = now;
  log(
    next,
    "update",
    `${markingDone ? "Tâche terminée" : "Tâche rouverte"} : ${taskLabel(next, task)}`,
    { op: "restore", store: "tasks", id, before },
    now,
  );
  return next;
}

// Deleting a project cascades over everything that references it: tasks,
// time entries, memo entries and their points, each tombstoned so the
// deletion survives sync merges. No activity entry — a cascade of this size
// has no single-row undo; the UI asks for confirmation instead.
export function deleteProject(
  doc: EnvDoc,
  id: string,
  now = Date.now(),
): EnvDoc {
  const next = clone(doc);
  if (!next.projects.some((p) => p.id === id)) return doc;
  next.projects = next.projects.filter((p) => p.id !== id);
  next.tombstones.projects[id] = now;
  for (const task of next.tasks.filter((t) => t.projectId === id)) {
    next.tombstones.tasks[task.id] = now;
  }
  next.tasks = next.tasks.filter((t) => t.projectId !== id);
  for (const entry of next.timeEntries.filter((e) => e.projectId === id)) {
    next.tombstones.timeEntries[entry.id] = now;
  }
  next.timeEntries = next.timeEntries.filter((e) => e.projectId !== id);
  const memoIds = new Set(
    next.memoEntries.filter((e) => e.projectId === id).map((e) => e.id),
  );
  for (const memoId of memoIds) next.tombstones.memoEntries[memoId] = now;
  next.memoEntries = next.memoEntries.filter((e) => !memoIds.has(e.id));
  for (const point of next.memoPoints.filter((p) => memoIds.has(p.entryId))) {
    next.tombstones.memoPoints[point.id] = now;
  }
  next.memoPoints = next.memoPoints.filter((p) => !memoIds.has(p.entryId));
  return next;
}

export function deleteTask(doc: EnvDoc, id: string, now = Date.now()): EnvDoc {
  const next = clone(doc);
  const task = next.tasks.find((t) => t.id === id);
  if (!task) return doc;
  next.tasks = next.tasks.filter((t) => t.id !== id);
  next.tombstones.tasks[id] = now;
  log(
    next,
    "delete",
    `Tâche supprimée : ${taskLabel(next, task)}`,
    { op: "insert", store: "tasks", row: task },
    now,
  );
  return next;
}

// --- time entries --------------------------------------------------------

function insertEntry(
  doc: EnvDoc,
  entry: Omit<TimeEntryRec, "id" | "createdAt" | "updatedAt">,
  now: number,
): string {
  const id = uid();
  doc.timeEntries.push({
    ...entry,
    id,
    createdAt: isoAt(now),
    updatedAt: now,
  });
  return id;
}

export function addTimeEntries(
  doc: EnvDoc,
  date: string,
  text: string,
  now = Date.now(),
): { doc: EnvDoc; inserted: number; errors: string[] } {
  const next = clone(doc);
  const errors: string[] = [];
  let inserted = 0;
  for (const result of parseTimeText(text)) {
    if (isParseError(result)) {
      errors.push(`${result.raw} — ${result.error}`);
      continue;
    }
    const projectId = ensureProject(next, result.project, now);
    insertEntry(
      next,
      {
        date,
        minutes: result.minutes,
        projectId,
        label: result.label,
        reported: false,
        rawText: result.raw,
      },
      now,
    );
    inserted += 1;
  }
  return { doc: inserted > 0 ? next : doc, inserted, errors };
}

export function addTimeStructured(
  doc: EnvDoc,
  date: string,
  minutes: number,
  project: string,
  label: string | null,
  now = Date.now(),
): { doc: EnvDoc; error?: string; entryId?: string } {
  const cleanProject = project.trim();
  if (!cleanProject || !Number.isInteger(minutes) || minutes <= 0) {
    return { doc, error: "durée et projet requis" };
  }
  const next = clone(doc);
  const projectId = ensureProject(next, cleanProject, now);
  const cleanLabel = label?.trim() || null;
  const entryId = insertEntry(
    next,
    {
      date,
      minutes,
      projectId,
      label: cleanLabel,
      reported: false,
      rawText: `${formatMinutes(minutes)} ${cleanProject}${cleanLabel ? ` ${cleanLabel}` : ""}`,
    },
    now,
  );
  return { doc: next, entryId };
}

export function updateTimeEntry(
  doc: EnvDoc,
  id: string,
  line: string,
  now = Date.now(),
): { doc: EnvDoc; error?: string } {
  const parsed = parseTimeLine(line);
  if (isParseError(parsed)) return { doc, error: parsed.error };
  return rewriteTimeEntry(doc, id, now, (next, entry) => {
    entry.minutes = parsed.minutes;
    entry.projectId = ensureProject(next, parsed.project, now);
    entry.label = parsed.label;
    entry.rawText = parsed.raw;
  });
}

// Keeps the project as is, so its name may contain spaces.
export function setTimeEntryFields(
  doc: EnvDoc,
  id: string,
  fields: { minutes?: number; label?: string },
  now = Date.now(),
): { doc: EnvDoc; error?: string } {
  return rewriteTimeEntry(doc, id, now, (next, entry) => {
    entry.minutes = fields.minutes ?? entry.minutes;
    if (fields.label !== undefined) entry.label = fields.label.trim() || null;
    const project = projectById(next, entry.projectId)?.name ?? "";
    entry.rawText = [formatMinutes(entry.minutes), project, entry.label]
      .filter(Boolean)
      .join(" ");
  });
}

function rewriteTimeEntry(
  doc: EnvDoc,
  id: string,
  now: number,
  apply: (next: EnvDoc, entry: EnvDoc["timeEntries"][number]) => void,
): { doc: EnvDoc; error?: string } {
  const next = clone(doc);
  const entry = next.timeEntries.find((e) => e.id === id);
  if (!entry) return { doc, error: "entrée introuvable" };
  const before = {
    minutes: entry.minutes,
    projectId: entry.projectId,
    label: entry.label,
    rawText: entry.rawText,
  };
  apply(next, entry);
  entry.updatedAt = now;
  log(
    next,
    "update",
    `Temps modifié : « ${before.rawText} » → « ${entry.rawText} » (${entry.date})`,
    { op: "restore", store: "timeEntries", id, before },
    now,
  );
  return { doc: next };
}

export function moveTimeEntry(
  doc: EnvDoc,
  id: string,
  date: string,
  now = Date.now(),
): EnvDoc {
  const entry = doc.timeEntries.find((e) => e.id === id);
  if (!entry || entry.date === date) return doc;
  const next = clone(doc);
  const target = next.timeEntries.find((e) => e.id === id)!;
  const before = { date: target.date };
  target.date = date;
  target.updatedAt = now;
  log(
    next,
    "update",
    `Temps déplacé : ${target.rawText} (${before.date} → ${date})`,
    { op: "restore", store: "timeEntries", id, before },
    now,
  );
  return next;
}

export function deleteTimeEntry(
  doc: EnvDoc,
  id: string,
  now = Date.now(),
): EnvDoc {
  const next = clone(doc);
  const entry = next.timeEntries.find((e) => e.id === id);
  if (!entry) return doc;
  next.timeEntries = next.timeEntries.filter((e) => e.id !== id);
  next.tombstones.timeEntries[id] = now;
  log(
    next,
    "delete",
    `Temps supprimé : ${entry.rawText} (${entry.date})`,
    { op: "insert", store: "timeEntries", row: entry },
    now,
  );
  return next;
}

export function setReported(
  doc: EnvDoc,
  id: string,
  reported: boolean,
  now = Date.now(),
): EnvDoc {
  const next = clone(doc);
  const entry = next.timeEntries.find((e) => e.id === id);
  if (!entry) return doc;
  entry.reported = reported;
  entry.updatedAt = now;
  return next;
}

export function markDayReported(
  doc: EnvDoc,
  date: string,
  now = Date.now(),
): EnvDoc {
  const next = clone(doc);
  for (const entry of next.timeEntries) {
    if (entry.date === date && !entry.reported) {
      entry.reported = true;
      entry.updatedAt = now;
    }
  }
  return next;
}

// --- timer ---------------------------------------------------------------

export function startTimer(
  doc: EnvDoc,
  project: string,
  label: string | null,
  now = Date.now(),
): EnvDoc {
  const next = clone(doc);
  const projectId = ensureProject(next, project, now);
  next.runningTimer = {
    projectId,
    label: label?.trim() || null,
    startedAt: now,
    updatedAt: now,
  };
  return next;
}

export function pauseTimer(doc: EnvDoc, now = Date.now()): EnvDoc {
  if (!doc.runningTimer || doc.runningTimer.pausedAt) return doc;
  const next = clone(doc);
  next.runningTimer = { ...next.runningTimer!, pausedAt: now, updatedAt: now };
  return next;
}

export function resumeTimer(doc: EnvDoc, now = Date.now()): EnvDoc {
  const timer = doc.runningTimer;
  if (!timer?.pausedAt) return doc;
  const next = clone(doc);
  next.runningTimer = {
    ...timer,
    pausedAt: null,
    pausedTotal: (timer.pausedTotal ?? 0) + (now - timer.pausedAt),
    updatedAt: now,
  };
  return next;
}

export function setTimerStart(
  doc: EnvDoc,
  startedAt: number,
  now = Date.now(),
): EnvDoc {
  if (!doc.runningTimer || startedAt > now) return doc;
  const next = clone(doc);
  next.runningTimer = { ...next.runningTimer!, startedAt, updatedAt: now };
  return next;
}

export function timerElapsedMs(
  timer: NonNullable<EnvDoc["runningTimer"]>,
  now = Date.now(),
): number {
  const pausedNow = timer.pausedAt ? now - timer.pausedAt : 0;
  return Math.max(0, now - timer.startedAt - (timer.pausedTotal ?? 0) - pausedNow);
}

export function stopTimer(doc: EnvDoc, date: string, now = Date.now()): EnvDoc {
  if (!doc.runningTimer) return doc;
  const next = clone(doc);
  const timer = next.runningTimer!;
  const minutes = roundTimerMinutes(timerElapsedMs(timer, now) / 1000);
  const projectName = projectById(next, timer.projectId)?.name ?? "?";
  insertEntry(
    next,
    {
      date,
      minutes,
      projectId: timer.projectId,
      label: timer.label,
      reported: false,
      rawText: `${formatMinutes(minutes)} ${projectName} (timer)`,
    },
    now,
  );
  next.runningTimer = null;
  return next;
}

export function cancelTimer(doc: EnvDoc, now = Date.now()): EnvDoc {
  if (!doc.runningTimer) return doc;
  const next = clone(doc);
  next.runningTimer = null;
  next.settings.updatedAt = Math.max(next.settings.updatedAt, now);
  return next;
}

// --- projects / weeks / settings ------------------------------------------

export function renameProject(
  doc: EnvDoc,
  id: string,
  name: string,
  now = Date.now(),
): { doc: EnvDoc; error?: string } {
  const trimmed = name.trim();
  if (!trimmed) return { doc, error: "nom requis" };
  const clash = doc.projects.find(
    (p) => p.id !== id && p.name.toLowerCase() === trimmed.toLowerCase(),
  );
  if (clash) return { doc, error: "nom déjà utilisé" };
  const next = clone(doc);
  const project = next.projects.find((p) => p.id === id);
  if (!project) return { doc, error: "projet introuvable" };
  project.name = trimmed;
  project.updatedAt = now;
  return { doc: next };
}

export function setProjectArchived(
  doc: EnvDoc,
  id: string,
  archived: boolean,
  now = Date.now(),
): EnvDoc {
  const next = clone(doc);
  const project = next.projects.find((p) => p.id === id);
  if (!project) return doc;
  project.archived = archived;
  project.updatedAt = now;
  return next;
}

export function reorderProjects(
  doc: EnvDoc,
  orderedIds: string[],
  now = Date.now(),
): EnvDoc {
  const next = clone(doc);
  orderedIds.forEach((id, index) => {
    const project = next.projects.find((p) => p.id === id);
    if (project) {
      project.sortOrder = index;
      project.updatedAt = now;
    }
  });
  return next;
}

// Move a task into another project, placing it at its position within the
// target's ordered task ids.
export function moveTask(
  doc: EnvDoc,
  taskId: string,
  targetProjectId: string,
  orderedTargetIds: string[],
  now = Date.now(),
): EnvDoc {
  const next = clone(doc);
  const task = next.tasks.find((t) => t.id === taskId);
  const project = next.projects.find((p) => p.id === targetProjectId);
  if (!task || !project) return doc;
  task.projectId = targetProjectId;
  task.updatedAt = now;
  orderedTargetIds.forEach((id, index) => {
    const target = next.tasks.find((t) => t.id === id);
    if (target) {
      target.sortOrder = index;
      target.updatedAt = now;
    }
  });
  return next;
}

export function reorderTasks(
  doc: EnvDoc,
  orderedIds: string[],
  now = Date.now(),
): EnvDoc {
  const next = clone(doc);
  orderedIds.forEach((id, index) => {
    const task = next.tasks.find((t) => t.id === id);
    if (task) {
      task.sortOrder = index;
      task.updatedAt = now;
    }
  });
  return next;
}

export function toggleOffWeek(
  doc: EnvDoc,
  weekId: string,
  now = Date.now(),
): EnvDoc {
  const next = clone(doc);
  if (next.offWeeks.some((w) => w.id === weekId)) {
    next.offWeeks = next.offWeeks.filter((w) => w.id !== weekId);
    next.tombstones.offWeeks[weekId] = now;
  } else {
    next.offWeeks.push({ id: weekId, updatedAt: now });
    delete next.tombstones.offWeeks[weekId];
  }
  return next;
}

export function setTimeMode(
  doc: EnvDoc,
  timeMode: "external" | "internal",
  now = Date.now(),
): EnvDoc {
  const next = clone(doc);
  next.settings = { ...next.settings, timeMode, updatedAt: now };
  return next;
}

export function setWeeklyGoal(
  doc: EnvDoc,
  minutes: number | null,
  now = Date.now(),
): EnvDoc {
  const next = clone(doc);
  next.settings = { ...next.settings, weeklyGoalMinutes: minutes, updatedAt: now };
  return next;
}

export function setFeature(
  doc: EnvDoc,
  key: FeatureKey,
  enabled: boolean,
  now = Date.now(),
): EnvDoc {
  const next = clone(doc);
  next.settings = {
    ...next.settings,
    features: { ...next.settings.features, [key]: enabled },
    updatedAt: now,
  };
  return next;
}

export function setEnvName(
  doc: EnvDoc,
  name: string,
  now = Date.now(),
): EnvDoc {
  const next = clone(doc);
  next.settings = { ...next.settings, name: name.trim(), updatedAt: now };
  return next;
}

// --- activity revert -------------------------------------------------------

export function revertActivity(
  doc: EnvDoc,
  id: string,
  now = Date.now(),
): { doc: EnvDoc; error?: string } {
  const next = clone(doc);
  const entry = next.activity.find((a) => a.id === id);
  if (!entry || entry.undone) return { doc, error: "déjà annulé" };
  const undo = entry.undo;
  if (undo.op === "insert") {
    if (undo.store === "tasks") {
      next.tasks.push({ ...(undo.row as TaskRec), updatedAt: now });
      delete next.tombstones.tasks[(undo.row as TaskRec).id];
    } else {
      next.timeEntries.push({ ...(undo.row as TimeEntryRec), updatedAt: now });
      delete next.tombstones.timeEntries[(undo.row as TimeEntryRec).id];
    }
  } else {
    if (undo.store === "tasks") {
      const task = next.tasks.find((t) => t.id === undo.id);
      if (task) Object.assign(task, undo.before, { updatedAt: now });
    } else {
      const target = next.timeEntries.find((e) => e.id === undo.id);
      if (target) Object.assign(target, undo.before, { updatedAt: now });
    }
  }
  entry.undone = true;
  entry.updatedAt = now;
  return { doc: next };
}

// --- memos ----------------------------------------------------------------

function topMemoEntrySortOrder(doc: EnvDoc, projectId: string): number {
  const orders = doc.memoEntries
    .filter((e) => e.projectId === projectId)
    .map((e) => e.sortOrder);
  return (orders.length ? Math.min(...orders) : 1) - 1;
}

function bottomMemoPointSortOrder(
  doc: EnvDoc,
  entryId: string,
  parentId: string | null,
): number {
  const orders = doc.memoPoints
    .filter((p) => p.entryId === entryId && p.parentId === parentId)
    .map((p) => p.sortOrder);
  return (orders.length ? Math.max(...orders) : -1) + 1;
}

export function addMemoEntry(
  doc: EnvDoc,
  projectId: string,
  title: string,
  now = Date.now(),
): { doc: EnvDoc; error?: string } {
  const clean = title.trim();
  if (!clean) return { doc, error: "titre requis" };
  const next = clone(doc);
  next.memoEntries.push({
    id: uid(),
    projectId,
    title: clean,
    archived: false,
    sortOrder: topMemoEntrySortOrder(next, projectId),
    createdAt: isoAt(now),
    updatedAt: now,
  });
  return { doc: next };
}

export function renameMemoEntry(
  doc: EnvDoc,
  id: string,
  title: string,
  now = Date.now(),
): { doc: EnvDoc; error?: string } {
  const clean = title.trim();
  if (!clean) return { doc, error: "titre requis" };
  const next = clone(doc);
  const entry = next.memoEntries.find((e) => e.id === id);
  if (!entry) return { doc };
  entry.title = clean;
  entry.updatedAt = now;
  return { doc: next };
}

export function setMemoEntryArchived(
  doc: EnvDoc,
  id: string,
  archived: boolean,
  now = Date.now(),
): EnvDoc {
  const next = clone(doc);
  const entry = next.memoEntries.find((e) => e.id === id);
  if (!entry) return doc;
  entry.archived = archived;
  entry.updatedAt = now;
  return next;
}

export function deleteMemoEntry(
  doc: EnvDoc,
  id: string,
  now = Date.now(),
): EnvDoc {
  const next = clone(doc);
  if (!next.memoEntries.some((e) => e.id === id)) return doc;
  next.memoEntries = next.memoEntries.filter((e) => e.id !== id);
  next.tombstones.memoEntries[id] = now;
  for (const point of next.memoPoints.filter((p) => p.entryId === id)) {
    next.tombstones.memoPoints[point.id] = now;
  }
  next.memoPoints = next.memoPoints.filter((p) => p.entryId !== id);
  return next;
}

export function addMemoPoint(
  doc: EnvDoc,
  entryId: string,
  title: string,
  parentId: string | null = null,
  now = Date.now(),
): { doc: EnvDoc; error?: string } {
  const clean = title.trim();
  if (!clean) return { doc, error: "titre requis" };
  const next = clone(doc);
  next.memoPoints.push({
    id: uid(),
    entryId,
    parentId,
    title: clean,
    checked: false,
    archived: false,
    sortOrder: bottomMemoPointSortOrder(next, entryId, parentId),
    createdAt: isoAt(now),
    updatedAt: now,
  });
  return { doc: next };
}

export function renameMemoPoint(
  doc: EnvDoc,
  id: string,
  title: string,
  now = Date.now(),
): { doc: EnvDoc; error?: string } {
  const clean = title.trim();
  if (!clean) return { doc, error: "titre requis" };
  const next = clone(doc);
  const point = next.memoPoints.find((p) => p.id === id);
  if (!point) return { doc };
  point.title = clean;
  point.updatedAt = now;
  return { doc: next };
}

// Reorder one sibling list (the roots of an entry, or the children of one
// parent); ids outside the list keep their own order.
export function reorderMemoPoints(
  doc: EnvDoc,
  orderedIds: string[],
  now = Date.now(),
): EnvDoc {
  const next = clone(doc);
  orderedIds.forEach((id, index) => {
    const point = next.memoPoints.find((p) => p.id === id);
    if (point) {
      point.sortOrder = index;
      point.updatedAt = now;
    }
  });
  return next;
}

export function toggleMemoPoint(
  doc: EnvDoc,
  id: string,
  now = Date.now(),
): EnvDoc {
  const next = clone(doc);
  const point = next.memoPoints.find((p) => p.id === id);
  if (!point) return doc;
  point.checked = !point.checked;
  point.updatedAt = now;
  return next;
}

export function setMemoPointArchived(
  doc: EnvDoc,
  id: string,
  archived: boolean,
  now = Date.now(),
): EnvDoc {
  const next = clone(doc);
  const point = next.memoPoints.find((p) => p.id === id);
  if (!point) return doc;
  for (const row of next.memoPoints) {
    if (row.id === id || row.parentId === id) {
      row.archived = archived;
      row.updatedAt = now;
    }
  }
  return next;
}

export function deleteMemoPoint(
  doc: EnvDoc,
  id: string,
  now = Date.now(),
): EnvDoc {
  const next = clone(doc);
  if (!next.memoPoints.some((p) => p.id === id)) return doc;
  const doomed = next.memoPoints.filter(
    (p) => p.id === id || p.parentId === id,
  );
  for (const point of doomed) next.tombstones.memoPoints[point.id] = now;
  next.memoPoints = next.memoPoints.filter(
    (p) => p.id !== id && p.parentId !== id,
  );
  return next;
}

export function promoteMemoPoint(
  doc: EnvDoc,
  pointId: string,
  weekId: string,
  now = Date.now(),
): { doc: EnvDoc; error?: string } {
  const point = doc.memoPoints.find((p) => p.id === pointId);
  if (!point) return { doc, error: "point introuvable" };
  const entry = doc.memoEntries.find((e) => e.id === point.entryId);
  const project = entry ? projectById(doc, entry.projectId) : undefined;
  if (!project) return { doc, error: "projet introuvable" };
  return addTaskStructured(doc, weekId, project.name, point.title, now);
}

export { emptyDoc, nowIso };
