import { weekDates } from "./week";

const DAY_FMT = new Intl.DateTimeFormat("fr-CH", {
  day: "numeric",
  month: "long",
  weekday: "long",
  timeZone: "UTC",
});

const SHORT_FMT = new Intl.DateTimeFormat("fr-CH", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

function utcDate(iso: string): Date {
  return new Date(`${iso}T00:00:00Z`);
}

// "2026-W33" -> { week: "S33", range: "10 – 16 août" }
export function weekLabel(weekId: string): { week: string; range: string } {
  const dates = weekDates(weekId);
  const monday = utcDate(dates[0]);
  const sunday = utcDate(dates[6]);
  const week = `S${Number(weekId.split("-W")[1])}`;
  if (monday.getUTCMonth() === sunday.getUTCMonth()) {
    const month = SHORT_FMT.formatToParts(monday).find((p) => p.type === "month")!.value;
    return { week, range: `${monday.getUTCDate()} – ${sunday.getUTCDate()} ${month}` };
  }
  return { week, range: `${SHORT_FMT.format(monday)} – ${SHORT_FMT.format(sunday)}` };
}

// "2026-08-13 09:41:00" or "2026-08-13" -> "13 août"
export function shortDate(iso: string): string {
  return SHORT_FMT.format(utcDate(iso.slice(0, 10)));
}

// "2026-08-13" -> "Jeudi 13 août"; the first of the month reads "1er".
export function dayTitle(iso: string): string {
  const label = DAY_FMT.format(utcDate(iso)).replace(" 1 ", " 1er ");
  return label.charAt(0).toUpperCase() + label.slice(1);
}

// Timer durations snap to 5 minutes, minimum 5.
export function roundTimerMinutes(elapsedSeconds: number): number {
  return Math.max(5, Math.round(elapsedSeconds / 60 / 5) * 5);
}
