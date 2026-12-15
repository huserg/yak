import { describe, expect, it } from "vitest";
import { emptyDoc } from "./types";
import { featureEnabled } from "./selectors";
import {
  ensureRecurring,
  setTaskPriority,
  setTaskDeadline,
  moveTask,
  pauseTimer,
  resumeTimer,
  setTimerStart,
  addTaskStructured,
  addTimeEntries,
  addTimeStructured,
  cancelTimer,
  deleteProject,
  deleteTask,
  deleteTimeEntry,
  markDayReported,
  moveTimeEntry,
  renameProject,
  renameTask,
  revertActivity,
  setFeature,
  setProjectArchived,
  setTimeMode,
  startTimer,
  stopTimer,
  toggleOffWeek,
  toggleTask,
  updateTimeEntry,
  addMemoEntry,
  addMemoPoint,
  deleteMemoEntry,
  deleteMemoPoint,
  renameMemoEntry,
  reorderMemoPoints,
  renameMemoPoint,
  setMemoEntryArchived,
  setMemoPointArchived,
  toggleMemoPoint,
  promoteMemoPoint,
} from "./mutations";

// Anchored inside 2026-W33 so recurrence week comparisons are meaningful.
const T0 = Date.UTC(2026, 7, 12, 10, 0, 0);

function docWithTask() {
  let doc = emptyDoc();
  doc = addTaskStructured(doc, "2026-W33", "GLOBEX", "première", T0).doc;
  return doc;
}

describe("addTaskStructured", () => {
  it("creates the project and inserts the task first", () => {
    let doc = docWithTask();
    doc = addTaskStructured(doc, "2026-W33", "GLOBEX", "seconde", T0 + 1).doc;
    const globexTasks = doc.tasks
      .filter((t) => doc.projects.find((p) => p.id === t.projectId)?.name === "GLOBEX")
      .sort((a, b) => a.sortOrder - b.sortOrder);
    expect(globexTasks.map((t) => t.title)).toEqual(["seconde", "première"]);
    expect(doc.projects).toHaveLength(1);
  });
  it("reuses project case-insensitively and reactivates archived", () => {
    let doc = docWithTask();
    doc = setProjectArchived(doc, doc.projects[0].id, true, T0 + 1);
    doc = addTaskStructured(doc, "2026-W33", "globex", "réveil", T0 + 2).doc;
    expect(doc.projects).toHaveLength(1);
    expect(doc.projects[0].archived).toBe(false);
  });
});

describe("toggleTask", () => {
  it("marks done with completedAt and logs activity", () => {
    let doc = docWithTask();
    doc = toggleTask(doc, doc.tasks[0].id, T0 + 5);
    expect(doc.tasks[0].status).toBe("done");
    expect(doc.tasks[0].completedAt).not.toBeNull();
    expect(doc.activity[0].summary).toContain("Tâche terminée");
  });
});

describe("delete + revert", () => {
  it("deleteTask tombstones and revert reinserts", () => {
    let doc = docWithTask();
    const id = doc.tasks[0].id;
    doc = deleteTask(doc, id, T0 + 5);
    expect(doc.tasks).toHaveLength(0);
    expect(doc.tombstones.tasks[id]).toBe(T0 + 5);
    doc = revertActivity(doc, doc.activity[0].id, T0 + 6).doc;
    expect(doc.tasks).toHaveLength(1);
    expect(doc.tasks[0].id).toBe(id);
    expect(doc.tombstones.tasks[id]).toBeUndefined();
    expect(doc.activity[0].undone).toBe(true);
  });
  it("revert of rename restores the old title", () => {
    let doc = docWithTask();
    const id = doc.tasks[0].id;
    doc = renameTask(doc, id, "renommée", T0 + 5).doc;
    doc = revertActivity(doc, doc.activity[0].id, T0 + 6).doc;
    expect(doc.tasks[0].title).toBe("première");
  });
});

describe("time entries", () => {
  it("parses multi-line text and creates projects", () => {
    const result = addTimeEntries(emptyDoc(), "2026-08-13", "1h Todo pos\nx", T0);
    expect(result.inserted).toBe(1);
    expect(result.errors).toHaveLength(1);
    expect(result.doc.timeEntries[0].minutes).toBe(60);
    expect(result.doc.projects[0].name).toBe("Todo");
  });
  it("update reparses and revert restores", () => {
    let { doc } = addTimeStructured(emptyDoc(), "2026-08-13", 60, "GLOBEX", null, T0);
    const id = doc.timeEntries[0].id;
    doc = updateTimeEntry(doc, id, "1h30 GLOBEX stats", T0 + 1).doc;
    expect(doc.timeEntries[0].minutes).toBe(90);
    doc = revertActivity(doc, doc.activity[0].id, T0 + 2).doc;
    expect(doc.timeEntries[0].minutes).toBe(60);
  });
  it("moveTimeEntry changes the date and revert restores it", () => {
    let { doc } = addTimeStructured(emptyDoc(), "2026-08-13", 60, "GLOBEX", null, T0);
    const id = doc.timeEntries[0].id;
    doc = moveTimeEntry(doc, id, "2026-08-11", T0 + 1);
    expect(doc.timeEntries[0].date).toBe("2026-08-11");
    doc = revertActivity(doc, doc.activity[0].id, T0 + 2).doc;
    expect(doc.timeEntries[0].date).toBe("2026-08-13");
  });
  it("moveTimeEntry is a no-op on same date or unknown id", () => {
    const { doc } = addTimeStructured(emptyDoc(), "2026-08-13", 60, "GLOBEX", null, T0);
    const id = doc.timeEntries[0].id;
    expect(moveTimeEntry(doc, id, "2026-08-13", T0 + 1)).toBe(doc);
    expect(moveTimeEntry(doc, "nope", "2026-08-11", T0 + 1)).toBe(doc);
  });
  it("deleteTimeEntry tombstones and reports flow works", () => {
    let { doc } = addTimeStructured(emptyDoc(), "2026-08-13", 60, "GLOBEX", null, T0);
    const { doc: doc2 } = addTimeStructured(doc, "2026-08-13", 30, "GLOBEX", "x", T0 + 1);
    doc = markDayReported(doc2, "2026-08-13", T0 + 2);
    expect(doc.timeEntries.every((e) => e.reported)).toBe(true);
    const id = doc.timeEntries[0].id;
    doc = deleteTimeEntry(doc, id, T0 + 3);
    expect(doc.timeEntries).toHaveLength(1);
    expect(doc.tombstones.timeEntries[id]).toBe(T0 + 3);
  });
});

describe("timer", () => {
  it("start then stop creates a rounded entry for today", () => {
    let doc = startTimer(emptyDoc(), "GLOBEX", "notes", T0);
    expect(doc.runningTimer?.label).toBe("notes");
    doc = stopTimer(doc, "2026-08-13", T0 + 23 * 60_000);
    expect(doc.runningTimer).toBeNull();
    expect(doc.timeEntries[0].minutes).toBe(25);
    expect(doc.timeEntries[0].label).toBe("notes");
  });
  it("cancel discards", () => {
    let doc = startTimer(emptyDoc(), "GLOBEX", null, T0);
    doc = cancelTimer(doc, T0 + 1);
    expect(doc.runningTimer).toBeNull();
    expect(doc.timeEntries).toHaveLength(0);
  });
});

describe("misc", () => {
  it("toggleOffWeek adds then removes with tombstone", () => {
    let doc = toggleOffWeek(emptyDoc(), "2026-W33", T0);
    expect(doc.offWeeks.map((w) => w.id)).toEqual(["2026-W33"]);
    doc = toggleOffWeek(doc, "2026-W33", T0 + 1);
    expect(doc.offWeeks).toHaveLength(0);
    expect(doc.tombstones.offWeeks["2026-W33"]).toBe(T0 + 1);
  });
  it("renameProject rejects clashes", () => {
    let doc = docWithTask();
    doc = addTaskStructured(doc, "2026-W33", "ACME", "x", T0 + 1).doc;
    const result = renameProject(doc, doc.projects[1].id, "globex", T0 + 2);
    expect(result.error).toBeTruthy();
  });
  it("setTimeMode switches", () => {
    const doc = setTimeMode(emptyDoc(), "internal", T0);
    expect(doc.settings.timeMode).toBe("internal");
  });
});

describe("deleteProject", () => {
  function docWithLinked() {
    let doc = docWithTask();
    doc = addTimeStructured(doc, "2026-08-12", 60, "GLOBEX", "réunion", T0 + 1).doc;
    const projectId = doc.projects[0].id;
    doc = addMemoEntry(doc, projectId, "séance", T0 + 2).doc;
    doc = addMemoPoint(doc, doc.memoEntries[0].id, "point", null, T0 + 3).doc;
    doc = addTaskStructured(doc, "2026-W33", "Autre", "reste", T0 + 4).doc;
    return { doc, projectId };
  }
  it("cascades over tasks, time entries and memos with tombstones", () => {
    const { doc, projectId } = docWithLinked();
    const taskId = doc.tasks.find((t) => t.projectId === projectId)!.id;
    const entryId = doc.timeEntries[0].id;
    const memoId = doc.memoEntries[0].id;
    const pointId = doc.memoPoints[0].id;
    const next = deleteProject(doc, projectId, T0 + 5);
    expect(next.projects.map((p) => p.name)).toEqual(["Autre"]);
    expect(next.tasks.map((t) => t.title)).toEqual(["reste"]);
    expect(next.timeEntries).toHaveLength(0);
    expect(next.memoEntries).toHaveLength(0);
    expect(next.memoPoints).toHaveLength(0);
    expect(next.tombstones.projects[projectId]).toBe(T0 + 5);
    expect(next.tombstones.tasks[taskId]).toBe(T0 + 5);
    expect(next.tombstones.timeEntries[entryId]).toBe(T0 + 5);
    expect(next.tombstones.memoEntries[memoId]).toBe(T0 + 5);
    expect(next.tombstones.memoPoints[pointId]).toBe(T0 + 5);
  });
  it("ignores an unknown id", () => {
    const { doc } = docWithLinked();
    expect(deleteProject(doc, "nope", T0 + 5)).toBe(doc);
  });
});

describe("récurrence", () => {
  it("recreates a done recurring task in the new week and keeps history", () => {
    let doc = addTaskStructured(emptyDoc(), "2026-W33", "GLOBEX", "weekly", T0, true).doc;
    const original = doc.tasks[0].id;
    doc = toggleTask(doc, original, T0 + 1);
    doc = ensureRecurring(doc, "2026-W34", T0 + 2);
    expect(doc.tasks).toHaveLength(2);
    const old = doc.tasks.find((t) => t.id === original)!;
    const fresh = doc.tasks.find((t) => t.id !== original)!;
    expect(old.status).toBe("done");
    expect(old.recurring).toBeFalsy();
    expect(fresh.status).toBe("todo");
    expect(fresh.recurring).toBe(true);
    expect(fresh.createdWeek).toBe("2026-W34");
  });
  it("does nothing for an undone recurring task or same week", () => {
    let doc = addTaskStructured(emptyDoc(), "2026-W33", "GLOBEX", "weekly", T0, true).doc;
    expect(ensureRecurring(doc, "2026-W34", T0 + 1)).toBe(doc);
    doc = toggleTask(doc, doc.tasks[0].id, T0 + 1);
    expect(ensureRecurring(doc, "2026-W33", T0 + 2)).toBe(doc);
  });
});

describe("priorité", () => {
  it("sets a priority directly, including back to none", () => {
    let doc = docWithTask();
    const id = doc.tasks[0].id;
    doc = setTaskPriority(doc, id, "low", T0 + 1);
    expect(doc.tasks[0].priority).toBe("low");
    expect(doc.tasks[0].updatedAt).toBe(T0 + 1);
    doc = setTaskPriority(doc, id, undefined, T0 + 2);
    expect(doc.tasks[0].priority).toBeUndefined();
  });
  it("sets and clears a deadline", () => {
    let doc = docWithTask();
    const id = doc.tasks[0].id;
    doc = setTaskDeadline(doc, id, "2026-10-21", T0 + 1);
    expect(doc.tasks[0].deadline).toBe("2026-10-21");
    expect(doc.tasks[0].updatedAt).toBe(T0 + 1);
    doc = setTaskDeadline(doc, id, undefined, T0 + 2);
    expect(doc.tasks[0].deadline).toBeUndefined();
  });
  it("setTaskPriority ignores an unknown id", () => {
    const doc = docWithTask();
    expect(setTaskPriority(doc, "nope", "high", T0 + 1)).toBe(doc);
  });
  it("returns the created task's id", () => {
    const result = addTaskStructured(emptyDoc(), "2026-W33", "GLOBEX", "t", T0);
    expect(result.taskId).toBe(result.doc.tasks[0].id);
    expect(addTaskStructured(emptyDoc(), "2026-W33", "", "t", T0).taskId)
      .toBeUndefined();
  });
  it("accepts a priority at creation", () => {
    const doc = addTaskStructured(
      emptyDoc(), "2026-W33", "GLOBEX", "urgente", T0, false, "high",
    ).doc;
    expect(doc.tasks[0].priority).toBe("high");
  });
  it("is inherited by the recurring copy", () => {
    let doc = addTaskStructured(
      emptyDoc(), "2026-W33", "GLOBEX", "weekly", T0, true, "low",
    ).doc;
    doc = toggleTask(doc, doc.tasks[0].id, T0 + 1);
    doc = ensureRecurring(doc, "2026-W34", T0 + 2);
    const fresh = doc.tasks.find((t) => t.status === "todo")!;
    expect(fresh.priority).toBe("low");
  });
});

describe("timer pause + édition", () => {
  it("pauses, resumes and excludes paused time from the total", () => {
    let doc = startTimer(emptyDoc(), "GLOBEX", null, T0);
    doc = pauseTimer(doc, T0 + 10 * 60_000);
    doc = resumeTimer(doc, T0 + 20 * 60_000);
    doc = stopTimer(doc, "2026-08-14", T0 + 30 * 60_000);
    expect(doc.timeEntries[0].minutes).toBe(20);
  });
  it("stopping while paused also excludes the current pause", () => {
    let doc = startTimer(emptyDoc(), "GLOBEX", null, T0);
    doc = pauseTimer(doc, T0 + 15 * 60_000);
    doc = stopTimer(doc, "2026-08-14", T0 + 60 * 60_000);
    expect(doc.timeEntries[0].minutes).toBe(15);
  });
  it("setTimerStart adjusts the start within bounds", () => {
    let doc = startTimer(emptyDoc(), "GLOBEX", null, T0);
    doc = setTimerStart(doc, T0 - 30 * 60_000, T0 + 1);
    doc = stopTimer(doc, "2026-08-14", T0 + 30 * 60_000);
    expect(doc.timeEntries[0].minutes).toBe(60);
  });
});

describe("features", () => {
  it("defaults to enabled, toggles off and back on", () => {
    let doc = emptyDoc();
    expect(featureEnabled(doc, "scrum")).toBe(true);
    doc = setFeature(doc, "scrum", false, T0);
    expect(featureEnabled(doc, "scrum")).toBe(false);
    expect(featureEnabled(doc, "weekly")).toBe(true);
    expect(doc.settings.updatedAt).toBe(T0);
    doc = setFeature(doc, "scrum", true, T0 + 1);
    expect(featureEnabled(doc, "scrum")).toBe(true);
  });
});

describe("moveTask", () => {
  it("moves a task to another project at the given position", () => {
    let doc = addTaskStructured(emptyDoc(), "2026-W33", "GLOBEX", "a", T0).doc;
    doc = addTaskStructured(doc, "2026-W33", "ACME", "b", T0 + 1).doc;
    doc = addTaskStructured(doc, "2026-W33", "ACME", "c", T0 + 2).doc;
    const a = doc.tasks.find((t) => t.title === "a")!;
    const acme = doc.projects.find((p) => p.name === "ACME")!;
    const c = doc.tasks.find((t) => t.title === "c")!;
    const b = doc.tasks.find((t) => t.title === "b")!;
    doc = moveTask(doc, a.id, acme.id, [c.id, a.id, b.id], T0 + 3);
    const moved = doc.tasks.find((t) => t.id === a.id)!;
    expect(moved.projectId).toBe(acme.id);
    const order = doc.tasks
      .filter((t) => t.projectId === acme.id)
      .sort((x, y) => x.sortOrder - y.sortOrder)
      .map((t) => t.title);
    expect(order).toEqual(["c", "a", "b"]);
  });
});

function docWithMemo() {
  let doc = docWithTask();
  const projectId = doc.projects[0].id;
  doc = addMemoEntry(doc, projectId, "Séance 1", T0).doc;
  const entryId = doc.memoEntries[0].id;
  doc = addMemoPoint(doc, entryId, "point A", null, T0 + 1).doc;
  doc = addMemoPoint(doc, entryId, "point B", null, T0 + 2).doc;
  doc = addMemoPoint(doc, entryId, "sous A1", doc.memoPoints[0].id, T0 + 3).doc;
  return doc;
}

describe("mémos", () => {
  it("adds entries on top and points at the bottom", () => {
    let doc = docWithMemo();
    const projectId = doc.projects[0].id;
    doc = addMemoEntry(doc, projectId, "Séance 2", T0 + 10).doc;
    const sorted = [...doc.memoEntries].sort((a, b) => a.sortOrder - b.sortOrder);
    expect(sorted.map((e) => e.title)).toEqual(["Séance 2", "Séance 1"]);
    const roots = doc.memoPoints.filter((p) => p.parentId === null);
    expect(roots.map((p) => p.title)).toEqual(["point A", "point B"]);
    expect(roots[0].sortOrder).toBeLessThan(roots[1].sortOrder);
  });
  it("rejects empty titles", () => {
    const doc = docWithMemo();
    expect(addMemoEntry(doc, doc.projects[0].id, "  ", T0).error).toBeTruthy();
    expect(addMemoPoint(doc, doc.memoEntries[0].id, "", null, T0).error).toBeTruthy();
    expect(renameMemoEntry(doc, doc.memoEntries[0].id, " ", T0).error).toBeTruthy();
    expect(renameMemoPoint(doc, doc.memoPoints[0].id, " ", T0).error).toBeTruthy();
  });
  it("toggles a point and keeps it in the list", () => {
    let doc = docWithMemo();
    const id = doc.memoPoints[0].id;
    doc = toggleMemoPoint(doc, id, T0 + 5);
    expect(doc.memoPoints.find((p) => p.id === id)?.checked).toBe(true);
    doc = toggleMemoPoint(doc, id, T0 + 6);
    expect(doc.memoPoints.find((p) => p.id === id)?.checked).toBe(false);
  });
  it("archiving a parent archives its sub-points", () => {
    let doc = docWithMemo();
    const parent = doc.memoPoints.find((p) => p.title === "point A")!;
    doc = setMemoPointArchived(doc, parent.id, true, T0 + 5);
    expect(doc.memoPoints.find((p) => p.title === "sous A1")?.archived).toBe(true);
  });
  it("deleting a parent tombstones its sub-points", () => {
    let doc = docWithMemo();
    const parent = doc.memoPoints.find((p) => p.title === "point A")!;
    const child = doc.memoPoints.find((p) => p.title === "sous A1")!;
    doc = deleteMemoPoint(doc, parent.id, T0 + 5);
    expect(doc.memoPoints.some((p) => p.id === parent.id)).toBe(false);
    expect(doc.memoPoints.some((p) => p.id === child.id)).toBe(false);
    expect(doc.tombstones.memoPoints[parent.id]).toBe(T0 + 5);
    expect(doc.tombstones.memoPoints[child.id]).toBe(T0 + 5);
  });
  it("deleting an entry tombstones the entry and all its points", () => {
    let doc = docWithMemo();
    const entryId = doc.memoEntries[0].id;
    doc = deleteMemoEntry(doc, entryId, T0 + 5);
    expect(doc.memoEntries).toHaveLength(0);
    expect(doc.memoPoints).toHaveLength(0);
    expect(doc.tombstones.memoEntries[entryId]).toBe(T0 + 5);
    expect(Object.keys(doc.tombstones.memoPoints)).toHaveLength(3);
  });
  it("archives and unarchives an entry", () => {
    let doc = docWithMemo();
    const id = doc.memoEntries[0].id;
    doc = setMemoEntryArchived(doc, id, true, T0 + 5);
    expect(doc.memoEntries[0].archived).toBe(true);
    doc = setMemoEntryArchived(doc, id, false, T0 + 6);
    expect(doc.memoEntries[0].archived).toBe(false);
  });
  it("reorders points inside their own list", () => {
    let doc = docWithMemo();
    const entryId = doc.memoEntries[0].id;
    const roots = doc.memoPoints
      .filter((p) => p.entryId === entryId && p.parentId === null)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    expect(roots.map((p) => p.title)).toEqual(["point A", "point B"]);
    doc = reorderMemoPoints(doc, [roots[1].id, roots[0].id], T0 + 20);
    const after = doc.memoPoints
      .filter((p) => p.entryId === entryId && p.parentId === null)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    expect(after.map((p) => p.title)).toEqual(["point B", "point A"]);
    expect(after[0].updatedAt).toBe(T0 + 20);
    // Points left out of the list keep their own order untouched.
    const child = doc.memoPoints.find((p) => p.title === "sous A1")!;
    expect(child.updatedAt).toBe(T0 + 3);
  });
  it("promotes a point into a weekly task of the same project", () => {
    const doc = docWithMemo();
    const point = doc.memoPoints.find((p) => p.title === "point B")!;
    const next = promoteMemoPoint(doc, point.id, "2026-W33", T0 + 5).doc;
    const task = next.tasks.find((t) => t.title === "point B")!;
    expect(task.projectId).toBe(doc.projects[0].id);
    expect(task.createdWeek).toBe("2026-W33");
    expect(next.memoPoints.find((p) => p.id === point.id)?.checked).toBe(false);
  });
});

describe("addTimeStructured id", () => {
  it("addTimeStructured returns the new entry id", () => {
    const result = addTimeStructured(emptyDoc(), "2026-12-15", 30, "GLOBEX", null, 1);
    expect(result.entryId).toBeDefined();
    expect(result.doc.timeEntries.map((e) => e.id)).toEqual([result.entryId]);
  });
});
