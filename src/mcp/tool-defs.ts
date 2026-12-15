import { z } from "zod";
import { isValidWeekId } from "@/lib/week";
import type { Handlers } from "./tools";

const week = z
  .string()
  .regex(/^\d{4}-W\d{2}$/)
  .refine(isValidWeekId, "semaine ISO invalide, ex. 2026-W51")
  .describe("ISO week, e.g. 2026-W51");
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("YYYY-MM-DD");
const priority = z.enum(["high", "low"]);

// Single source for the MCP server, the direct CLI commands and the published skill.
export const TOOL_DEFS: { name: keyof Handlers; description: string; input: z.ZodRawShape }[] = [
  { name: "list_projects", description: "List active projects.", input: {} },
  {
    name: "list_tasks",
    description:
      "List tasks of a week (open tasks carried over from earlier weeks included), plus open overdue tasks not in that list.",
    input: {
      week: week.optional().describe("Defaults to the current week"),
      include_done: z.boolean().optional().describe("Include tasks completed that week"),
    },
  },
  {
    name: "add_task",
    description: "Add a task. An unknown project is created.",
    input: {
      title: z.string().min(1),
      project: z.string().min(1),
      week: week.optional().describe("Week the task starts in, defaults to the current week"),
      deadline: date.optional(),
      priority: priority.optional(),
    },
  },
  {
    name: "update_task",
    description:
      "Update a task. A task has no day of its own: putting it on a day means setting its deadline. null clears deadline or priority.",
    input: {
      id: z.string(),
      title: z.string().min(1).optional(),
      project: z.string().min(1).optional().describe("Existing project name"),
      deadline: date.nullable().optional(),
      priority: priority.nullable().optional(),
    },
  },
  {
    name: "complete_task",
    description: "Mark a task done (done: true) or reopen it (done: false).",
    input: { id: z.string(), done: z.boolean() },
  },
  {
    name: "list_time_entries",
    description: "List time entries of a week.",
    input: { week: week.optional().describe("Defaults to the current week") },
  },
  {
    name: "add_time_entry",
    description: "Log time spent on a project. An unknown project is created.",
    input: {
      project: z.string().min(1),
      minutes: z.number().int().positive(),
      date: date.optional().describe("Defaults to today"),
      note: z.string().optional(),
    },
  },
  {
    name: "update_time_entry",
    description: "Update a time entry. An empty note clears it.",
    input: {
      id: z.string(),
      minutes: z.number().int().positive().optional(),
      note: z.string().optional(),
      date: date.optional(),
    },
  },
];
