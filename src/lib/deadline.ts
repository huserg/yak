// Deadlines are plain local dates (YYYY-MM-DD), compared as strings.
export type DeadlineState = "upcoming" | "today" | "late";

export function deadlineState(deadline: string, today: string): DeadlineState {
  if (deadline < today) return "late";
  return deadline === today ? "today" : "upcoming";
}

// Calendar tone of a task: its deadline state while open, "done" after.
export function taskTone(
  task: { deadline?: string; status: "todo" | "done" },
  today: string,
): DeadlineState | "done" {
  if (task.status === "done" || !task.deadline) return "done";
  return deadlineState(task.deadline, today);
}

// Tone of a calendar day: the open tasks win over the finished ones.
export function dayTone(
  tasks: { deadline?: string; status: "todo" | "done" }[],
  today: string,
): DeadlineState | "done" {
  const open = tasks.find((t) => t.status === "todo");
  return open ? taskTone(open, today) : "done";
}

// "21.10", with the year only when it differs from today's.
export function deadlineLabel(deadline: string, today: string): string {
  const [year, month, day] = deadline.split("-");
  const short = `${day}.${month}`;
  return year === today.slice(0, 4) ? short : `${short}.${year.slice(2)}`;
}

// Flat cross-project listing for the deadline sort: earliest deadline first
// (overdue ones naturally lead), tasks without a deadline last in their
// manual order. Ties keep the incoming order.
export function deadlineRows<G extends { tasks: { deadline?: string }[] }>(
  groups: G[],
): { task: G["tasks"][number]; group: G }[] {
  const rows = groups.flatMap((group) =>
    group.tasks.map((task) => ({ task, group })),
  );
  const dated = rows
    .filter((r) => r.task.deadline)
    .sort((a, b) => a.task.deadline!.localeCompare(b.task.deadline!));
  return [...dated, ...rows.filter((r) => !r.task.deadline)];
}
