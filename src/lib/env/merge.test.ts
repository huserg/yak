import { describe, expect, it } from "vitest";
import { emptyDoc, normalizeDoc, type EnvDoc, type TaskRec } from "./types";
import { mergeDocs } from "./merge";

function task(id: string, title: string, updatedAt: number): TaskRec {
  return {
    id,
    projectId: "p1",
    title,
    status: "todo",
    sortOrder: 0,
    createdWeek: "2026-W33",
    completedAt: null,
    createdAt: "2026-08-13 08:00:00",
    updatedAt,
  };
}

function base(): EnvDoc {
  const doc = emptyDoc();
  doc.projects = [
    { id: "p1", name: "GLOBEX", archived: false, sortOrder: 0, updatedAt: 1 },
  ];
  return doc;
}

describe("mergeDocs", () => {
  it("unions records keeping the freshest version", () => {
    const a = base();
    a.tasks = [task("t1", "locale", 10)];
    const b = base();
    b.tasks = [task("t1", "distante", 20), task("t2", "autre", 5)];
    const merged = mergeDocs(a, b);
    expect(merged.tasks.find((t) => t.id === "t1")?.title).toBe("distante");
    expect(merged.tasks).toHaveLength(2);
  });
  it("a newer tombstone wins over an older update", () => {
    const a = base();
    a.tasks = [task("t1", "vivante", 10)];
    const b = base();
    b.tombstones.tasks["t1"] = 20;
    const merged = mergeDocs(a, b);
    expect(merged.tasks).toHaveLength(0);
    expect(merged.tombstones.tasks["t1"]).toBe(20);
  });
  it("an update newer than the tombstone resurrects the record", () => {
    const a = base();
    a.tasks = [task("t1", "ressuscitée", 30)];
    const b = base();
    b.tombstones.tasks["t1"] = 20;
    const merged = mergeDocs(a, b);
    expect(merged.tasks).toHaveLength(1);
    expect(merged.tombstones.tasks["t1"]).toBeUndefined();
  });
  it("keeps the freshest settings and timer", () => {
    const a = base();
    a.settings = { timeMode: "internal", name: "A", updatedAt: 30 };
    a.runningTimer = { projectId: "p1", label: null, startedAt: 5, updatedAt: 5 };
    const b = base();
    b.settings = { timeMode: "external", name: "B", updatedAt: 10 };
    b.runningTimer = { projectId: "p1", label: "x", startedAt: 8, updatedAt: 8 };
    const merged = mergeDocs(a, b);
    expect(merged.settings.timeMode).toBe("internal");
    expect(merged.runningTimer?.label).toBe("x");
  });
});

describe("normalizeDoc", () => {
  it("fills stores and tombstones missing from older documents", () => {
    const old = emptyDoc() as Partial<EnvDoc>;
    delete old.memoEntries;
    delete old.memoPoints;
    delete (old.tombstones as Partial<EnvDoc["tombstones"]>).memoEntries;
    delete (old.tombstones as Partial<EnvDoc["tombstones"]>).memoPoints;
    const doc = normalizeDoc(old as EnvDoc);
    expect(doc.memoEntries).toEqual([]);
    expect(doc.memoPoints).toEqual([]);
    expect(doc.tombstones.memoEntries).toEqual({});
    expect(doc.tombstones.memoPoints).toEqual({});
  });
});

describe("mergeDocs with a pre-1.6.0 (legacy) document", () => {
  it("throws when merging an un-normalized legacy document", () => {
    const legacy = emptyDoc() as Partial<EnvDoc>;
    delete legacy.memoEntries;
    delete legacy.memoPoints;
    delete (legacy.tombstones as Partial<EnvDoc["tombstones"]>).memoEntries;
    delete (legacy.tombstones as Partial<EnvDoc["tombstones"]>).memoPoints;
    expect(() => mergeDocs(emptyDoc(), legacy as EnvDoc)).toThrow();
  });
  it("does not throw once the legacy document is normalized first", () => {
    const legacy = emptyDoc() as Partial<EnvDoc>;
    delete legacy.memoEntries;
    delete legacy.memoPoints;
    delete (legacy.tombstones as Partial<EnvDoc["tombstones"]>).memoEntries;
    delete (legacy.tombstones as Partial<EnvDoc["tombstones"]>).memoPoints;
    let merged: EnvDoc | undefined;
    expect(() => {
      merged = mergeDocs(emptyDoc(), normalizeDoc(legacy as EnvDoc));
    }).not.toThrow();
    expect(merged?.memoEntries).toEqual([]);
    expect(merged?.memoPoints).toEqual([]);
  });
});

describe("merge des stores mémo", () => {
  it("merges concurrent point edits and honors tombstones", () => {
    const base = emptyDoc();
    base.memoPoints = [
      {
        id: "p1",
        entryId: "e1",
        parentId: null,
        title: "a",
        checked: false,
        archived: false,
        sortOrder: 0,
        createdAt: "2026-08-17 10:00:00",
        updatedAt: 1,
      },
      {
        id: "p2",
        entryId: "e1",
        parentId: null,
        title: "b",
        checked: false,
        archived: false,
        sortOrder: 1,
        createdAt: "2026-08-17 10:00:00",
        updatedAt: 1,
      },
    ];
    const a = structuredClone(base);
    a.memoPoints[0] = { ...a.memoPoints[0], checked: true, updatedAt: 5 };
    const b = structuredClone(base);
    b.memoPoints = b.memoPoints.filter((p) => p.id !== "p2");
    b.tombstones.memoPoints.p2 = 6;
    const merged = mergeDocs(a, b);
    expect(merged.memoPoints).toHaveLength(1);
    expect(merged.memoPoints[0]).toMatchObject({ id: "p1", checked: true });
    expect(merged.tombstones.memoPoints.p2).toBe(6);
  });
});
