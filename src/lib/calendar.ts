// Calendar maths on local ISO dates (YYYY-MM-DD), weeks start on Monday.
import { addDays } from "./week";

export type CalendarFormat = "week" | "month" | "year";

function utcDate(iso: string): Date {
  return new Date(`${iso}T00:00:00Z`);
}

function isoOf(year: number, monthIndex: number, day: number): string {
  return new Date(Date.UTC(year, monthIndex, day)).toISOString().slice(0, 10);
}

export function mondayOf(iso: string): string {
  return addDays(iso, -((utcDate(iso).getUTCDay() + 6) % 7));
}

export function weekDays(iso: string): string[] {
  const monday = mondayOf(iso);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

// Full Monday-to-Sunday weeks covering the month of `iso`.
export function monthWeeks(iso: string): string[][] {
  const date = utcDate(iso);
  const first = isoOf(date.getUTCFullYear(), date.getUTCMonth(), 1);
  const last = isoOf(date.getUTCFullYear(), date.getUTCMonth() + 1, 0);
  const weeks: string[][] = [];
  for (let monday = mondayOf(first); monday <= last; monday = addDays(monday, 7)) {
    weeks.push(weekDays(monday));
  }
  return weeks;
}

// First day of each month of the year of `iso`.
export function yearMonths(iso: string): string[] {
  const year = utcDate(iso).getUTCFullYear();
  return Array.from({ length: 12 }, (_, m) => isoOf(year, m, 1));
}

// Months clamp to the 1st so stepping never skips a short month.
export function shiftAnchor(
  anchor: string,
  format: CalendarFormat,
  step: 1 | -1,
): string {
  const date = utcDate(anchor);
  if (format === "week") return addDays(anchor, 7 * step);
  if (format === "month") {
    return isoOf(date.getUTCFullYear(), date.getUTCMonth() + step, 1);
  }
  return isoOf(date.getUTCFullYear() + step, 0, 1);
}

export function calendarRange(
  anchor: string,
  format: CalendarFormat,
): { start: string; end: string } {
  const date = utcDate(anchor);
  if (format === "week") {
    const days = weekDays(anchor);
    return { start: days[0], end: days[6] };
  }
  if (format === "month") {
    return {
      start: isoOf(date.getUTCFullYear(), date.getUTCMonth(), 1),
      end: isoOf(date.getUTCFullYear(), date.getUTCMonth() + 1, 0),
    };
  }
  return {
    start: isoOf(date.getUTCFullYear(), 0, 1),
    end: isoOf(date.getUTCFullYear(), 11, 31),
  };
}

const MONTH_FMT = new Intl.DateTimeFormat("fr-CH", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const DAY_MONTH_FMT = new Intl.DateTimeFormat("fr-CH", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

// "19 oct. – 25 oct. 2026", "octobre 2026", "2026".
export function periodLabel(anchor: string, format: CalendarFormat): string {
  const { start, end } = calendarRange(anchor, format);
  if (format === "year") return start.slice(0, 4);
  if (format === "month") return MONTH_FMT.format(utcDate(start));
  return `${DAY_MONTH_FMT.format(utcDate(start))} – ${DAY_MONTH_FMT.format(utcDate(end))} ${end.slice(0, 4)}`;
}

export function monthName(iso: string): string {
  const label = new Intl.DateTimeFormat("fr-CH", {
    month: "long",
    timeZone: "UTC",
  }).format(utcDate(iso));
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function groupByDate<T extends { deadline?: string }>(
  tasks: T[],
): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const task of tasks) {
    if (!task.deadline) continue;
    const list = map.get(task.deadline) ?? [];
    list.push(task);
    map.set(task.deadline, list);
  }
  return map;
}

// Copy of `byDate` where today also leads with the open overdue tasks,
// oldest first, as a reminder.
export function withOverdueToday<
  T extends { deadline?: string; status: "todo" | "done" },
>(byDate: Map<string, T[]>, today: string): Map<string, T[]> {
  const overdue = [...byDate.entries()]
    .filter(([day]) => day < today)
    .sort(([a], [b]) => a.localeCompare(b))
    .flatMap(([, tasks]) => tasks.filter((t) => t.status === "todo"));
  if (overdue.length === 0) return byDate;
  const map = new Map(byDate);
  map.set(today, [...overdue, ...(byDate.get(today) ?? [])]);
  return map;
}
