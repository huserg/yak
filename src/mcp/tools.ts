import { formatMinutes } from "@/lib/format";
import {
  addTaskStructured,
  addTimeStructured,
  moveTask,
  moveTimeEntry,
  renameTask,
  setTaskDeadline,
  setTaskPriority,
  toggleTask,
  updateTimeEntry,
} from "@/lib/env/mutations";
import {
  allProjects,
  findProjectByName,
  projectById,
  tasksForWeek,
  tasksWithDeadline,
  timeEntriesForWeek,
  type TaskView,
} from "@/lib/env/selectors";
import type { EnvDoc, TaskPriority } from "@/lib/env/types";
import { currentWeekId, todayISO } from "@/lib/week";
import type { Remote } from "./remote";

function taskOut(t: TaskView) {
  return {
    id: t.id,
    title: t.title,
    project: t.projectName,
    status: t.status,
    priority: t.priority ?? null,
    deadline: t.deadline ?? null,
  };
}

const TASK_NOT_FOUND = "tâche introuvable";
const ENTRY_NOT_FOUND = "entrée introuvable";

function updateTaskFields(
  doc: EnvDoc,
  input: {
    id: string;
    title?: string;
    project?: string;
    deadline?: string | null;
    priority?: TaskPriority | null;
  },
): { doc: EnvDoc; error?: string } {
  if (!doc.tasks.some((t) => t.id === input.id)) return { doc, error: TASK_NOT_FOUND };
  let next = doc;
  if (input.title !== undefined) {
    const renamed = renameTask(next, input.id, input.title);
    if (renamed.error) return { doc, error: renamed.error };
    next = renamed.doc;
  }
  if (input.project !== undefined) {
    const project = findProjectByName(next, input.project);
    if (!project) return { doc, error: `projet introuvable : ${input.project}` };
    const targetIds = next.tasks
      .filter((t) => t.projectId === project.id && t.id !== input.id)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((t) => t.id);
    next = moveTask(next, input.id, project.id, [...targetIds, input.id]);
  }
  if (input.deadline !== undefined) {
    next = setTaskDeadline(next, input.id, input.deadline ?? undefined);
  }
  if (input.priority !== undefined) {
    next = setTaskPriority(next, input.id, input.priority ?? undefined);
  }
  return { doc: next };
}

function updateEntryFields(
  doc: EnvDoc,
  input: { id: string; minutes?: number; note?: string; date?: string },
): { doc: EnvDoc; error?: string } {
  const entry = doc.timeEntries.find((e) => e.id === input.id);
  if (!entry) return { doc, error: ENTRY_NOT_FOUND };
  let next = doc;
  if (input.minutes !== undefined || input.note !== undefined) {
    const project = projectById(doc, entry.projectId)?.name ?? "";
    // updateTimeEntry re-parses a "duration project label" line whose project is one word.
    if (/\s/.test(project)) {
      return { doc, error: "projet à plusieurs mots : modifie cette entrée dans l'app" };
    }
    const label = (input.note ?? entry.label ?? "").trim();
    const line = `${formatMinutes(input.minutes ?? entry.minutes)} ${project}${label ? ` ${label}` : ""}`;
    const updated = updateTimeEntry(next, input.id, line);
    if (updated.error) return { doc, error: updated.error };
    next = updated.doc;
  }
  if (input.date !== undefined) next = moveTimeEntry(next, input.id, input.date);
  return { doc: next };
}

// One handler per MCP tool; getRemote rejects when no environment is linked.
export function createHandlers(getRemote: () => Promise<Remote>) {
  const handlers = {
    async list_projects() {
      const doc = await (await getRemote()).load();
      return allProjects(doc)
        .filter((p) => !p.archived)
        .map((p) => ({ id: p.id, name: p.name }));
    },

    async list_tasks(input: { week?: string; include_done?: boolean }) {
      const week = input.week ?? currentWeekId();
      const doc = await (await getRemote()).load();
      const all = tasksForWeek(doc, week);
      const listed = new Set(all.map((t) => t.id));
      const today = todayISO();
      const overdue = tasksWithDeadline(doc).filter(
        (t) => t.status === "todo" && t.deadline! < today && !listed.has(t.id),
      );
      return {
        week,
        tasks: all.filter((t) => input.include_done || t.status === "todo").map(taskOut),
        overdue: overdue.map(taskOut),
      };
    },

    async add_task(input: {
      title: string;
      project: string;
      week?: string;
      deadline?: string;
      priority?: TaskPriority;
    }) {
      const { taskId } = await (await getRemote()).apply((doc) =>
        addTaskStructured(
          doc,
          input.week ?? currentWeekId(),
          input.project,
          input.title,
          Date.now(),
          false,
          input.priority,
          input.deadline,
        ),
      );
      return { id: taskId! };
    },

    async update_task(input: {
      id: string;
      title?: string;
      project?: string;
      deadline?: string | null;
      priority?: TaskPriority | null;
    }) {
      await (await getRemote()).apply((doc) => updateTaskFields(doc, input));
      return { id: input.id };
    },

    async complete_task(input: { id: string; done: boolean }) {
      const status = input.done ? "done" : "todo";
      await (await getRemote()).apply((doc) => {
        const task = doc.tasks.find((t) => t.id === input.id);
        if (!task) return { doc, error: TASK_NOT_FOUND };
        return { doc: task.status === status ? doc : toggleTask(doc, input.id) };
      });
      return { id: input.id, status };
    },

    async list_time_entries(input: { week?: string }) {
      const week = input.week ?? currentWeekId();
      const doc = await (await getRemote()).load();
      return {
        week,
        entries: timeEntriesForWeek(doc, week).map((e) => ({
          id: e.id,
          date: e.date,
          minutes: e.minutes,
          project: e.projectName,
          label: e.label,
          reported: e.reported,
        })),
      };
    },

    async add_time_entry(input: {
      project: string;
      minutes: number;
      date?: string;
      note?: string;
    }) {
      const { entryId } = await (await getRemote()).apply((doc) =>
        addTimeStructured(
          doc,
          input.date ?? todayISO(),
          input.minutes,
          input.project,
          input.note ?? null,
        ),
      );
      return { id: entryId! };
    },

    async update_time_entry(input: {
      id: string;
      minutes?: number;
      note?: string;
      date?: string;
    }) {
      await (await getRemote()).apply((doc) => updateEntryFields(doc, input));
      return { id: input.id };
    },
  };

  // Agents issue tool calls in parallel: two writes on the same pulled
  // version would each create a missing project, and the merge keeps both.
  let queue: Promise<unknown> = Promise.resolve();
  const serial = Object.fromEntries(
    Object.entries(handlers).map(([name, fn]) => [
      name,
      (...args: unknown[]) => {
        const run = queue.then(() => (fn as (...a: unknown[]) => Promise<unknown>)(...args));
        queue = run.catch(() => undefined);
        return run;
      },
    ]),
  );
  return serial as typeof handlers;
}

export type Handlers = ReturnType<typeof createHandlers>;
