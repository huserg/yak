const DAY_MS = 86400000;
const WEEK_MS = 7 * DAY_MS;

export function isoWeekId(date: Date): string {
  // Shift to the Thursday of the same ISO week to determine the ISO year
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const year = d.getUTCFullYear();
  const yearStart = new Date(Date.UTC(year, 0, 1));
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / DAY_MS + 1) / 7);
  return `${year}-W${String(week).padStart(2, "0")}`;
}

export function currentWeekId(): string {
  return isoWeekId(new Date());
}

export function weekStart(weekId: string): Date {
  const [year, week] = weekId.split("-W").map(Number);
  // ISO: week 1 always contains January 4th
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const day = jan4.getUTCDay() || 7;
  const mondayW1 = new Date(jan4.getTime() - (day - 1) * DAY_MS);
  return new Date(mondayW1.getTime() + (week - 1) * WEEK_MS);
}

// Rejects W00, and W53 in a year with 52 ISO weeks.
export function isValidWeekId(weekId: string): boolean {
  if (!/^\d{4}-W\d{2}$/.test(weekId)) return false;
  const start = weekStart(weekId);
  return isoWeekId(new Date(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate())) === weekId;
}

export function addWeeks(weekId: string, n: number): string {
  const start = new Date(weekStart(weekId).getTime() + n * WEEK_MS);
  return isoWeekId(new Date(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate()));
}

export function weeksBetween(fromWeekId: string, toWeekId: string): number {
  return Math.round((weekStart(toWeekId).getTime() - weekStart(fromWeekId).getTime()) / WEEK_MS);
}

export function weekDates(weekId: string): string[] {
  const start = weekStart(weekId);
  return Array.from({ length: 7 }, (_, i) =>
    new Date(start.getTime() + i * DAY_MS).toISOString().slice(0, 10),
  );
}

// Carry-over count that skips weeks marked as off. Off weeks strictly
// after the creation week and up to the viewed week don't count.
export function effectiveCarryOver(
  createdWeek: string,
  viewedWeek: string,
  offWeeks: Iterable<string>,
): number {
  const total = weeksBetween(createdWeek, viewedWeek);
  if (total <= 0) return 0;
  let off = 0;
  for (const w of offWeeks) {
    if (w > createdWeek && w <= viewedWeek) off += 1;
  }
  return Math.max(0, total - off);
}

export function addDays(iso: string, n: number): string {
  const date = new Date(`${iso}T00:00:00Z`);
  return new Date(date.getTime() + n * DAY_MS).toISOString().slice(0, 10);
}

export function todayISO(): string {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10);
}
