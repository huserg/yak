import { describe, expect, it } from "vitest";
import { emptyDoc, type EnvDoc } from "./types";
import {
  groupByWeek,
  knownProjects,
  projectLinkedCounts,
  projectWorkspace,
  searchDoc,
  searchGrouped,
  weeklyTrend,
  minutesByProject,
  tasksForWeek,
  timeEntriesForWeek,
  reportedEntries,
  unreportedEntries,
  memoEntries,
} from "./selectors";
import {
  addMemoEntry,
  addMemoPoint,
  setMemoEntryArchived,
  setMemoPointArchived,
  setProjectArchived,
  addTaskStructured,
} from "./mutations";

function fixture(): EnvDoc {
  const doc = emptyDoc();
  doc.projects = [
    { id: "p1", name: "GLOBEX", archived: false, sortOrder: 0, updatedAt: 1 },
    { id: "p2", name: "acme", archived: false, sortOrder: 1, updatedAt: 1 },
    { id: "p3", name: "Old", archived: true, sortOrder: 2, updatedAt: 1 },
  ];
  doc.tasks = [
    { id: "t1", projectId: "p1", title: "vieille", status: "todo", sortOrder: 0, createdWeek: "2026-W30", completedAt: null, createdAt: "2026-07-20 08:00:00", updatedAt: 1 },
    { id: "t2", projectId: "p1", title: "courante", status: "todo", sortOrder: 1, createdWeek: "2026-W33", completedAt: null, createdAt: "2026-08-10 08:00:00", updatedAt: 1 },
    { id: "t3", projectId: "p2", title: "finie cette semaine", status: "done", sortOrder: 0, createdWeek: "2026-W32", completedAt: "2026-08-11 10:00:00", createdAt: "2026-08-04 08:00:00", updatedAt: 1 },
    { id: "t4", projectId: "p2", title: "finie avant", status: "done", sortOrder: 1, createdWeek: "2026-W30", completedAt: "2026-07-28 10:00:00", createdAt: "2026-07-20 08:00:00", updatedAt: 1 },
    { id: "t5", projectId: "p3", title: "archivée", status: "todo", sortOrder: 0, createdWeek: "2026-W32", completedAt: null, createdAt: "2026-08-04 08:00:00", updatedAt: 1 },
    { id: "t6", projectId: "p1", title: "future", status: "todo", sortOrder: 2, createdWeek: "2026-W34", completedAt: null, createdAt: "2026-08-17 08:00:00", updatedAt: 1 },
  ];
  doc.timeEntries = [
    { id: "e1", date: "2026-08-10", minutes: 60, projectId: "p2", label: "pos", reported: false, rawText: "1h acme pos", createdAt: "2026-08-10 09:00:00", updatedAt: 1 },
    { id: "e2", date: "2026-08-12", minutes: 150, projectId: "p1", label: "stats", reported: false, rawText: "2h30 GLOBEX stats", createdAt: "2026-08-12 09:00:00", updatedAt: 1 },
    { id: "e3", date: "2026-08-03", minutes: 30, projectId: "p1", label: null, reported: true, rawText: "30m GLOBEX", createdAt: "2026-08-03 09:00:00", updatedAt: 1 },
  ];
  doc.memoEntries = [
    { id: "m1", projectId: "p1", title: "Séance stats", archived: false, sortOrder: 0, createdAt: "2026-08-11 10:00:00", updatedAt: 1 },
    { id: "m2", projectId: "p2", title: "Checklist", archived: false, sortOrder: 0, createdAt: "2026-08-12 10:00:00", updatedAt: 1 },
  ];
  doc.memoPoints = [
    { id: "mp1", entryId: "m2", parentId: null, title: "vérifier facture", checked: false, archived: false, sortOrder: 0, createdAt: "2026-08-12 10:01:00", updatedAt: 1 },
  ];
  return doc;
}

describe("knownProjects", () => {
  it("returns active projects in manual order", () => {
    expect(knownProjects(fixture())).toEqual(["GLOBEX", "acme"]);
  });
});

describe("tasksForWeek", () => {
  it("carries over old todos, shows week completions, hides archived and future", () => {
    const titles = tasksForWeek(fixture(), "2026-W33").map((t) => t.title);
    expect(titles).toContain("vieille");
    expect(titles).toContain("courante");
    expect(titles).toContain("finie cette semaine");
    expect(titles).not.toContain("finie avant");
    expect(titles).not.toContain("archivée");
    expect(titles).not.toContain("future");
  });
  it("orders by project order then task order", () => {
    const rows = tasksForWeek(fixture(), "2026-W33");
    expect(rows.map((t) => t.id)).toEqual(["t1", "t2", "t3"]);
  });
});

describe("time entries", () => {
  it("lists entries of a week", () => {
    const rows = timeEntriesForWeek(fixture(), "2026-W33");
    expect(rows.map((e) => e.id)).toEqual(["e1", "e2"]);
    expect(rows[0].projectName).toBe("acme");
  });
  it("lists unreported entries only", () => {
    expect(unreportedEntries(fixture()).map((e) => e.id)).toEqual(["e1", "e2"]);
  });

  it("lists reported entries inside the given window only", () => {
    expect(reportedEntries(fixture(), "2026-08-01").map((e) => e.id)).toEqual([
      "e3",
    ]);
    expect(reportedEntries(fixture(), "2026-08-05")).toEqual([]);
  });
  it("sums minutes by project", () => {
    expect(minutesByProject(fixture(), "2026-W33")).toEqual([
      { projectName: "acme", minutes: 60 },
      { projectName: "GLOBEX", minutes: 150 },
    ]);
  });
});

describe("searchDoc", () => {
  it("finds tasks and entries case/accent-insensitively", () => {
    const results = searchDoc(fixture(), "SEANCE");
    expect(results).toEqual([
      expect.objectContaining({ kind: "memo", id: "m1", projectName: "GLOBEX" }),
    ]);
    const byTitle = searchDoc(fixture(), "vieille");
    expect(byTitle[0]).toMatchObject({ kind: "task", title: "vieille" });
    const byProject = searchDoc(fixture(), "globex");
    expect(byProject.length).toBeGreaterThan(0);
    const byLabel = searchDoc(fixture(), "stats");
    expect(byLabel.some((r) => r.kind === "entry")).toBe(true);
  });
  it("returns nothing under 2 characters", () => {
    expect(searchDoc(fixture(), "p")).toHaveLength(0);
  });
  it("flattens tasks, memos then entries and honours the limit", () => {
    const all = searchDoc(fixture(), "globex");
    expect(all.map((r) => r.kind)).toEqual(["task", "task", "task", "memo", "entry", "entry"]);
    expect(searchDoc(fixture(), "globex", 2)).toHaveLength(2);
  });
});

describe("groupByWeek", () => {
  it("buckets by ISO week, newest week first, keeping item order", () => {
    const items = [{ d: "2026-08-12" }, { d: "2026-08-10" }, { d: "2026-08-03" }];
    const buckets = groupByWeek(items, (i) => i.d);
    expect(buckets.map((b) => b.weekId)).toEqual(["2026-W33", "2026-W32"]);
    expect(buckets[0].items.map((i) => i.d)).toEqual(["2026-08-12", "2026-08-10"]);
  });
  it("returns [] for no items", () => {
    expect(groupByWeek([], () => "")).toEqual([]);
  });
});

describe("projectWorkspace", () => {
  it("returns null for an unknown project", () => {
    expect(projectWorkspace(fixture(), "nope")).toBeNull();
  });
  it("collects open tasks across weeks, entries newest first, totals", () => {
    const ws = projectWorkspace(fixture(), "p1")!;
    expect(ws.project.name).toBe("GLOBEX");
    expect(ws.openTasks.map((t) => t.title)).toEqual(["vieille", "courante", "future"]);
    expect(ws.doneTasks).toEqual([]);
    expect(ws.timeEntries.map((e) => e.id)).toEqual(["e2", "e3"]);
    expect(ws.totals).toEqual({ openTasks: 3, memoEntries: 1, minutes: 180 });
  });
  it("orders done tasks by completion desc and keeps archived projects", () => {
    const ws = projectWorkspace(fixture(), "p2")!;
    expect(ws.doneTasks.map((t) => t.title)).toEqual(["finie cette semaine", "finie avant"]);
    expect(projectWorkspace(fixture(), "p3")!.project.archived).toBe(true);
  });
});

describe("searchGrouped", () => {
  it("matches tasks, memo titles, memo points and time entries, accent-insensitive", () => {
    expect(searchGrouped(fixture(), "seance").memoEntries.map((m) => m.id)).toEqual(["m1"]);
    expect(searchGrouped(fixture(), "facture").memoEntries.map((m) => m.id)).toEqual(["m2"]);
    const stats = searchGrouped(fixture(), "stats");
    expect(stats.tasks).toEqual([]);
    expect(stats.timeEntries.map((e) => e.id)).toEqual(["e2"]);
  });
  it("lists open tasks before done ones, done newest first, entries newest first", () => {
    const acme = searchGrouped(fixture(), "acme");
    expect(acme.tasks.map((t) => t.title)).toEqual(["finie cette semaine", "finie avant"]);
    const globex = searchGrouped(fixture(), "globex");
    expect(globex.tasks.map((t) => t.title)).toEqual(["vieille", "courante", "future"]);
    expect(globex.timeEntries.map((e) => e.id)).toEqual(["e2", "e3"]);
  });
  it("returns empty groups under 2 characters", () => {
    expect(searchGrouped(fixture(), "p")).toEqual({ tasks: [], memoEntries: [], timeEntries: [] });
  });
});

describe("weeklyTrend", () => {
  it("returns totals for the last n weeks ending at the given week", () => {
    const trend = weeklyTrend(fixture(), "2026-W33", 4);
    expect(trend).toHaveLength(4);
    expect(trend[3]).toMatchObject({ weekId: "2026-W33", minutes: 210 });
    expect(trend[2]).toMatchObject({ weekId: "2026-W32", minutes: 30 });
    expect(trend[0].minutes).toBe(0);
  });
});

describe("memoEntries", () => {
  it("nests sub-points, splits archived, newest entry first", () => {
    let doc = addTaskStructured(emptyDoc(), "2026-W33", "GLOBEX", "t", 1000).doc;
    const projectId = doc.projects[0].id;
    doc = addMemoEntry(doc, projectId, "Ancienne", 1000).doc;
    doc = addMemoEntry(doc, projectId, "Récente", 2000).doc;
    const oldEntry = doc.memoEntries.find((e) => e.title === "Ancienne")!;
    doc = addMemoPoint(doc, oldEntry.id, "A", null, 1001).doc;
    const rootA = doc.memoPoints[0];
    doc = addMemoPoint(doc, oldEntry.id, "A1", rootA.id, 1002).doc;
    doc = addMemoPoint(doc, oldEntry.id, "B", null, 1003).doc;
    const rootB = doc.memoPoints.find((p) => p.title === "B")!;
    doc = setMemoPointArchived(doc, rootB.id, true, 1004);
    doc = setMemoEntryArchived(
      doc, doc.memoEntries.find((e) => e.title === "Récente")!.id, true, 2001,
    );
    const view = memoEntries(doc, projectId);
    expect(view.entries.map((e) => e.title)).toEqual(["Ancienne"]);
    expect(view.archivedEntries.map((e) => e.title)).toEqual(["Récente"]);
    const entry = view.entries[0];
    expect(entry.points.map((p) => p.title)).toEqual(["A"]);
    expect(entry.points[0].children.map((p) => p.title)).toEqual(["A1"]);
    expect(entry.archivedPoints.map((p) => p.title)).toEqual(["B"]);
  });

  it("returns every active project's entries, newest first, when projectId is null", () => {
    let doc = addTaskStructured(emptyDoc(), "2026-W33", "GLOBEX", "t", 1000).doc;
    doc = addTaskStructured(doc, "2026-W33", "ACME", "t", 1000).doc;
    const globex = doc.projects.find((p) => p.name === "GLOBEX")!;
    const acme = doc.projects.find((p) => p.name === "ACME")!;
    doc = addMemoEntry(doc, globex.id, "GLOBEX ancienne", 1000).doc;
    doc = addMemoEntry(doc, acme.id, "ACME récente", 3000).doc;
    doc = addMemoEntry(doc, globex.id, "GLOBEX milieu", 2000).doc;
    const view = memoEntries(doc, null);
    expect(view.entries.map((e) => e.title)).toEqual([
      "ACME récente",
      "GLOBEX milieu",
      "GLOBEX ancienne",
    ]);
    expect(view.entries.map((e) => e.projectName)).toEqual([
      "ACME",
      "GLOBEX",
      "GLOBEX",
    ]);
  });

  it("leaves out entries of archived projects in the global view", () => {
    let doc = addTaskStructured(emptyDoc(), "2026-W33", "GLOBEX", "t", 1000).doc;
    doc = addTaskStructured(doc, "2026-W33", "ACME", "t", 1000).doc;
    const globex = doc.projects.find((p) => p.name === "GLOBEX")!;
    const acme = doc.projects.find((p) => p.name === "ACME")!;
    doc = addMemoEntry(doc, globex.id, "visible", 1000).doc;
    doc = addMemoEntry(doc, acme.id, "cachée", 2000).doc;
    doc = setProjectArchived(doc, acme.id, true, 2001);
    expect(memoEntries(doc, null).entries.map((e) => e.title)).toEqual(["visible"]);
    // Focusing the archived project still shows its own entries.
    expect(memoEntries(doc, acme.id).entries.map((e) => e.title)).toEqual(["cachée"]);
  });

  it("surfaces a point whose parent row is gone as a root point", () => {
    let doc = addTaskStructured(emptyDoc(), "2026-W33", "GLOBEX", "t", 1000).doc;
    const projectId = doc.projects[0].id;
    doc = addMemoEntry(doc, projectId, "Séance", 1000).doc;
    const entryId = doc.memoEntries[0].id;
    doc = addMemoPoint(doc, entryId, "Parent", null, 1001).doc;
    const parent = doc.memoPoints[0];
    doc = addMemoPoint(doc, entryId, "Orphelin", parent.id, 1002).doc;
    // Simulate the parent row having been deleted (e.g. by another device)
    // without cascading, unlike the deleteMemoPoint mutation.
    doc = {
      ...doc,
      memoPoints: doc.memoPoints.filter((p) => p.id !== parent.id),
    };
    const view = memoEntries(doc, projectId);
    const roots = view.entries[0].points.map((p) => p.title);
    expect(roots).toEqual(["Orphelin"]);
    expect(view.entries[0].points[0].children).toEqual([]);
  });

  it("surfaces a point whose parent is archived as a root, keeping the parent archived", () => {
    let doc = addTaskStructured(emptyDoc(), "2026-W33", "GLOBEX", "t", 1000).doc;
    const projectId = doc.projects[0].id;
    doc = addMemoEntry(doc, projectId, "Séance", 1000).doc;
    const entryId = doc.memoEntries[0].id;
    doc = addMemoPoint(doc, entryId, "Parent", null, 1001).doc;
    const parent = doc.memoPoints[0];
    doc = addMemoPoint(doc, entryId, "Enfant", parent.id, 1002).doc;
    // Simulate a cross-device conflict: the parent got archived (cascading
    // to the child at the time) but the child was later edited on another
    // device and its row won last-write-wins with archived: false.
    doc = {
      ...doc,
      memoPoints: doc.memoPoints.map((p) =>
        p.id === parent.id ? { ...p, archived: true } : p,
      ),
    };
    const view = memoEntries(doc, projectId);
    expect(view.entries[0].points.map((p) => p.title)).toEqual(["Enfant"]);
    expect(view.entries[0].points[0].children).toEqual([]);
    expect(view.entries[0].archivedPoints.map((p) => p.title)).toEqual([
      "Parent",
    ]);
  });
});

describe("projectLinkedCounts", () => {
  it("counts the project's tasks, time entries and memos", () => {
    let doc = fixture();
    doc = addMemoEntry(doc, "p1", "séance", 2).doc;
    doc = addMemoPoint(doc, doc.memoEntries[0].id, "point", null, 3).doc;
    expect(projectLinkedCounts(doc, "p1")).toEqual({
      tasks: 3,
      timeEntries: 2,
      memoEntries: 2,
      memoPoints: 1,
    });
    expect(projectLinkedCounts(doc, "p3")).toEqual({
      tasks: 1,
      timeEntries: 0,
      memoEntries: 0,
      memoPoints: 0,
    });
  });
});
