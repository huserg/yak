import { describe, expect, it } from "vitest";
import { addTaskStructured, addTimeStructured } from "@/lib/env/mutations";
import { emptyDoc, type EnvDoc } from "@/lib/env/types";
import { ToolError, type Remote } from "./remote";
import { createHandlers } from "./tools";

const WEEK = "2026-W51";

// Same contract as the real Remote: errors throw, unchanged docs skip the push.
function fakeRemote(initial: EnvDoc = emptyDoc()) {
  const state = { doc: initial, pushes: 0 };
  const remote: Remote = {
    async load() {
      return state.doc;
    },
    async apply(fn) {
      const { doc, error, ...rest } = fn(state.doc);
      if (error) throw new ToolError(error);
      if (doc !== state.doc) {
        state.doc = doc;
        state.pushes++;
      }
      return rest;
    },
  };
  return { state, handlers: createHandlers(async () => remote) };
}

function seeded() {
  let doc = emptyDoc();
  const a = addTaskStructured(doc, WEEK, "Pos", "Write spec", 1);
  doc = a.doc;
  const t = addTimeStructured(a.doc, "2026-12-15", 60, "Pos", "review", 2);
  doc = t.doc;
  return { doc, taskId: a.taskId!, entryId: t.entryId! };
}

describe("mcp tools", () => {
  it("list_projects lists active projects", async () => {
    const { handlers } = fakeRemote(seeded().doc);
    expect(await handlers.list_projects()).toEqual([
      { id: expect.any(String), name: "Pos" },
    ]);
  });

  it("list_tasks returns week tasks and overdue ones", async () => {
    let { doc } = seeded();
    doc = addTaskStructured(doc, "2099-W01", "Pos", "Late", 3, false, undefined, "2000-01-01").doc;
    const { handlers } = fakeRemote(doc);
    const result = await handlers.list_tasks({ week: WEEK });
    expect(result.week).toBe(WEEK);
    expect(result.tasks.map((t) => t.title)).toEqual(["Write spec"]);
    expect(result.tasks[0]).toMatchObject({ project: "Pos", status: "todo" });
    expect(result.overdue.map((t) => t.title)).toEqual(["Late"]);
  });

  it("list_tasks hides done tasks unless asked", async () => {
    const { doc, taskId } = seeded();
    const { handlers } = fakeRemote(doc);
    await handlers.complete_task({ id: taskId, done: true });
    const week = (await handlers.list_tasks({})).week;
    expect((await handlers.list_tasks({ week })).tasks).toEqual([]);
    expect((await handlers.list_tasks({ week, include_done: true })).tasks).toHaveLength(1);
  });

  it("add_task creates the task", async () => {
    const { handlers, state } = fakeRemote();
    const { id } = await handlers.add_task({
      title: "New",
      project: "Pos",
      week: WEEK,
      deadline: "2026-12-18",
      priority: "high",
    });
    expect(state.doc.tasks.find((t) => t.id === id)).toMatchObject({
      title: "New",
      deadline: "2026-12-18",
      priority: "high",
      createdWeek: WEEK,
    });
  });

  it("update_task changes fields in one push", async () => {
    const { doc, taskId } = seeded();
    const { handlers, state } = fakeRemote(doc);
    await handlers.update_task({
      id: taskId,
      title: "Renamed",
      deadline: "2026-12-20",
      priority: "low",
    });
    expect(state.pushes).toBe(1);
    expect(state.doc.tasks[0]).toMatchObject({
      title: "Renamed",
      deadline: "2026-12-20",
      priority: "low",
    });
  });

  it("update_task clears deadline with null", async () => {
    const { doc, taskId } = seeded();
    const { handlers, state } = fakeRemote(doc);
    await handlers.update_task({ id: taskId, deadline: "2026-12-20" });
    await handlers.update_task({ id: taskId, deadline: null });
    expect(state.doc.tasks[0].deadline).toBeUndefined();
  });

  it("update_task moves to an existing project", async () => {
    const seed = seeded();
    const { taskId } = seed;
    let { doc } = seed;
    doc = addTaskStructured(doc, WEEK, "Other", "x", 4).doc;
    const { handlers, state } = fakeRemote(doc);
    await handlers.update_task({ id: taskId, project: "other" });
    const other = state.doc.projects.find((p) => p.name === "Other")!;
    expect(state.doc.tasks.find((t) => t.id === taskId)!.projectId).toBe(other.id);
  });

  it("complete_task is idempotent", async () => {
    const { doc, taskId } = seeded();
    const { handlers, state } = fakeRemote(doc);
    expect(await handlers.complete_task({ id: taskId, done: true })).toEqual({
      id: taskId,
      status: "done",
    });
    await handlers.complete_task({ id: taskId, done: true });
    expect(state.pushes).toBe(1);
    await handlers.complete_task({ id: taskId, done: false });
    expect(state.doc.tasks[0].status).toBe("todo");
  });

  it("list_time_entries lists the week", async () => {
    const { handlers } = fakeRemote(seeded().doc);
    const result = await handlers.list_time_entries({ week: WEEK });
    expect(result.entries).toEqual([
      expect.objectContaining({
        date: "2026-12-15",
        minutes: 60,
        project: "Pos",
        label: "review",
        reported: false,
      }),
    ]);
  });

  it("add_time_entry creates the entry", async () => {
    const { handlers, state } = fakeRemote();
    const { id } = await handlers.add_time_entry({
      project: "Pos",
      minutes: 90,
      date: "2026-12-14",
      note: "call",
    });
    expect(state.doc.timeEntries.find((e) => e.id === id)).toMatchObject({
      minutes: 90,
      date: "2026-12-14",
      label: "call",
    });
  });

  it("update_time_entry changes minutes, note and date", async () => {
    const { doc, entryId } = seeded();
    const { handlers, state } = fakeRemote(doc);
    await handlers.update_time_entry({ id: entryId, minutes: 45, note: "done", date: "2026-12-16" });
    expect(state.doc.timeEntries[0]).toMatchObject({
      minutes: 45,
      label: "done",
      date: "2026-12-16",
    });
    expect(state.pushes).toBe(1);
  });

  it("update_time_entry keeps a multi-word project", async () => {
    const t = addTimeStructured(emptyDoc(), "2026-12-15", 60, "Acme Corp", "review", 2);
    const { handlers, state } = fakeRemote(t.doc);
    await handlers.update_time_entry({ id: t.entryId!, minutes: 30, note: "call" });
    const entry = state.doc.timeEntries[0];
    expect(entry).toMatchObject({ minutes: 30, label: "call", rawText: "30m Acme Corp call" });
    expect(state.doc.projects.map((p) => p.name)).toEqual(["Acme Corp"]);
  });

  it("rejects unknown ids without pushing", async () => {
    const { handlers, state } = fakeRemote(seeded().doc);
    await expect(handlers.update_task({ id: "nope", title: "x" })).rejects.toThrow("tâche introuvable");
    await expect(handlers.complete_task({ id: "nope", done: true })).rejects.toThrow("tâche introuvable");
    await expect(handlers.update_time_entry({ id: "nope", minutes: 5 })).rejects.toThrow("entrée introuvable");
    expect(state.pushes).toBe(0);
  });

  it("reports missing link", async () => {
    const handlers = createHandlers(async () => {
      throw new ToolError("Aucun environnement lié");
    });
    await expect(handlers.list_projects()).rejects.toThrow("Aucun environnement lié");
  });
});

describe("mcp tools concurrency", () => {
  it("runs concurrent calls one after the other", async () => {
    // Pull and push straddle an await, like the real remote over the network.
    let stored = emptyDoc();
    const remote: Remote = {
      async load() {
        return stored;
      },
      async apply(fn) {
        const { doc, error, ...rest } = fn(stored);
        if (error) throw new ToolError(error);
        await new Promise((r) => setTimeout(r, 5));
        stored = doc;
        return rest;
      },
    };
    const handlers = createHandlers(async () => remote);
    await Promise.all([
      handlers.add_task({ title: "T", project: "Pos", week: WEEK }),
      handlers.add_time_entry({ project: "Pos", minutes: 30, date: "2026-12-15" }),
    ]);
    expect(stored.projects.map((p) => p.name)).toEqual(["Pos"]);
    expect(stored.tasks).toHaveLength(1);
    expect(stored.timeEntries).toHaveLength(1);
  });
});
