"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { FloatEntryRow } from "@/components/float-entry-row";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  minutesByProject,
  reportedEntries,
  unreportedEntries,
  type EntryView,
} from "@/lib/env/selectors";
import { mutations, useEnv } from "@/lib/env/store";
import { WeekTrend } from "@/components/week-trend";
import { formatMinutes } from "@/lib/format";
import { dayTitle, weekLabel } from "@/lib/labels";
import { addDays, addWeeks, currentWeekId, todayISO } from "@/lib/week";

// How far back reported entries stay available for an undo.
const REPORTED_WINDOW_DAYS = 14;

// External mode: entries to report into the external tool.
function ExternalView() {
  const { doc, mutate } = useEnv();
  const [showReported, setShowReported] = useState(false);
  if (!doc) return null;
  const pending = unreportedEntries(doc);
  const done = showReported
    ? reportedEntries(doc, addDays(todayISO(), -REPORTED_WINDOW_DAYS))
    : [];
  // Group both lists by day so an entry ticked by mistake can be unticked
  // right where it was.
  const byDate = new Map<string, { pending: EntryView[]; done: EntryView[] }>();
  function bucket(date: string) {
    const existing = byDate.get(date);
    if (existing) return existing;
    const created: { pending: EntryView[]; done: EntryView[] } = {
      pending: [],
      done: [],
    };
    byDate.set(date, created);
    return created;
  }
  for (const entry of pending) bucket(entry.date).pending.push(entry);
  for (const entry of done) bucket(entry.date).done.push(entry);
  const dates = [...byDate.keys()].sort();
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-lg font-semibold">À reporter</h1>
        <button
          type="button"
          onClick={() => setShowReported((v) => !v)}
          className="rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          {showReported ? "Masquer les reportés" : "Afficher les reportés"}
        </button>
      </div>
      <WeekTrend />
      {pending.length === 0 && (
        <p className="text-sm text-muted-foreground">Tout est à jour ✓</p>
      )}
      <div className="flex flex-col gap-4 md:grid md:grid-cols-2 md:items-start">
        {dates.map((date) => {
          const day = byDate.get(date)!;
          const total = day.pending.reduce((sum, e) => sum + e.minutes, 0);
          return (
            <section key={date} className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">
                  {dayTitle(date)}{" "}
                  <span className="font-mono font-normal text-muted-foreground">
                    {day.pending.length === 0
                      ? "reporté"
                      : formatMinutes(total)}
                  </span>
                </h2>
                {day.pending.length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="border-primary text-primary hover:text-primary"
                    onClick={() =>
                      mutate((d) => mutations.markDayReported(d, date))
                    }
                  >
                    Tout marquer
                  </Button>
                )}
              </div>
              {[...day.pending, ...day.done].map((entry) => (
                <FloatEntryRow
                  key={entry.id}
                  id={entry.id}
                  minutes={entry.minutes}
                  projectName={entry.projectName}
                  label={entry.label}
                  reported={entry.reported}
                />
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}

// Internal mode: the app is the time tracker — per-project reports.
function InternalView() {
  const { doc } = useEnv();
  if (!doc) return null;
  const week = currentWeekId();
  const ranges = [
    { title: `Cette semaine (${weekLabel(week).week})`, weeks: [week] },
    {
      title: "4 dernières semaines",
      weeks: [0, 1, 2, 3].map((n) => addWeeks(week, -n)),
    },
  ];

  function exportCsv() {
    if (!doc) return;
    const rows = [["date", "minutes", "projet", "libellé"]];
    for (const entry of [...doc.timeEntries].sort((a, b) =>
      a.date.localeCompare(b.date),
    )) {
      const project =
        doc.projects.find((p) => p.id === entry.projectId)?.name ?? "?";
      rows.push([
        entry.date,
        String(entry.minutes),
        project,
        entry.label ?? "",
      ]);
    }
    const csv = rows
      .map((r) => r.map((c) => `"${c.replaceAll('"', '""')}"`).join(";"))
      .join("\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "yak-temps.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-lg font-semibold">Rapports</h1>
      <button
        type="button"
        onClick={exportCsv}
        className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-border text-sm font-medium hover:bg-muted md:w-auto md:px-5"
      >
        <Download className="size-4" />
        Exporter tout en CSV
      </button>
      <WeekTrend />
      <div className="flex flex-col gap-4 md:grid md:grid-cols-2 md:items-start">
        {ranges.map((range) => {
          const sums = new Map<string, number>();
          for (const weekId of range.weeks) {
            for (const sum of minutesByProject(doc, weekId)) {
              sums.set(
                sum.projectName,
                (sums.get(sum.projectName) ?? 0) + sum.minutes,
              );
            }
          }
          const rows = [...sums.entries()].sort((a, b) => b[1] - a[1]);
          const total = rows.reduce((acc, [, m]) => acc + m, 0);
          const max = Math.max(1, ...rows.map(([, m]) => m));
          return (
            <Card key={range.title} className="gap-2 py-4">
              <CardHeader className="px-4">
                <CardTitle className="text-base">
                  {range.title} — {formatMinutes(total)}
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-1 px-4 text-sm">
                {rows.length === 0 && (
                  <p className="text-muted-foreground">Aucun temps.</p>
                )}
                {rows.map(([projectName, minutes]) => (
                  <div
                    key={projectName}
                    className="flex items-center justify-between"
                  >
                    <span>{projectName}</span>
                    <span className="flex items-center gap-2">
                      <span
                        className="inline-block h-1.5 rounded-full bg-primary/50"
                        style={{ width: `${Math.round(80 * (minutes / max))}px` }}
                      />
                      <span className="font-mono">{formatMinutes(minutes)}</span>
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export function ReportScreen() {
  const { doc } = useEnv();
  if (!doc) return null;
  return doc.settings.timeMode === "internal" ? (
    <InternalView />
  ) : (
    <ExternalView />
  );
}
