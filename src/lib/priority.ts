import type { TaskPriority } from "@/lib/env/types";

export const PRIORITY_EMOJI: Record<TaskPriority, string> = {
  high: "🟠",
  low: "🔵",
};

export const PRIORITY_LABEL: Record<TaskPriority, string> = {
  high: "Priorité haute",
  low: "Priorité basse",
};

// Click order of the priority dot: none → high → low → none.
export const PRIORITY_CYCLE: (TaskPriority | undefined)[] = [
  undefined,
  "high",
  "low",
];

export type PriorityBand<G> = {
  priority: TaskPriority | null;
  groups: G[];
};

// Merged priority view: one band per priority (high, none, low), projects
// sorted alphabetically inside each band. Inside a band group, tasks with
// the most carried-over weeks come first; ties keep their manual order.
// Empty groups and bands are dropped.
export function priorityBands<
  T extends { priority?: TaskPriority; carriedOverWeeks?: number },
  G extends { tasks: T[] },
>(groups: G[], nameOf: (group: G) => string): PriorityBand<G>[] {
  const order: (TaskPriority | null)[] = ["high", null, "low"];
  return order
    .map((priority) => ({
      priority,
      groups: groups
        .map((group) => ({
          ...group,
          tasks: group.tasks
            .filter((t) => (t.priority ?? null) === priority)
            .sort(
              (a, b) => (b.carriedOverWeeks ?? 0) - (a.carriedOverWeeks ?? 0),
            ),
        }))
        .filter((group) => group.tasks.length > 0)
        .sort((a, b) =>
          nameOf(a).localeCompare(nameOf(b), undefined, {
            sensitivity: "base",
          }),
        ),
    }))
    .filter((band) => band.groups.length > 0);
}
