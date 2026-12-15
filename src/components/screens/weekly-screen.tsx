"use client";

import { Check } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { DeadlineBadge } from "@/components/deadline-badge";
import { TaskSortButton } from "@/components/task-sort-button";
import { WeekNav } from "@/components/week-nav";
import { WeeklyCopyButton } from "@/components/weekly-copy-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  minutesByProject,
  offWeeksSet,
  tasksForWeek,
  type TaskView,
} from "@/lib/env/selectors";
import { useEnv } from "@/lib/env/store";
import { formatMinutes } from "@/lib/format";
import { weekLabel } from "@/lib/labels";
import { deadlineRows } from "@/lib/deadline";
import { useTaskSort } from "@/lib/local-pref";
import { PRIORITY_EMOJI, priorityBands } from "@/lib/priority";
import { addWeeks, currentWeekId, effectiveCarryOver } from "@/lib/week";

export function WeeklyScreen() {
  const { doc } = useEnv();
  const params = useSearchParams();
  const [sort] = useTaskSort();
  if (!doc) return null;

  const weekId = params.get("w") ?? addWeeks(currentWeekId(), -1);
  const allTasks = tasksForWeek(doc, weekId);
  const done = allTasks.filter((t) => t.status === "done");
  const open = allTasks.filter((t) => t.status === "todo");
  const offSet = offWeeksSet(doc);
  // With priority sort on, project groups are re-emitted band by band
  // (high, none, low) so priorities read across projects. With deadline
  // sort, groups follow their earliest deadline, tasks sorted inside.
  const groupByProject = (list: TaskView[]) => {
    const map = new Map<string, TaskView[]>();
    for (const task of list) {
      const group = map.get(task.projectName) ?? [];
      group.push(task);
      map.set(task.projectName, group);
    }
    const groups = [...map.entries()].map(([name, tasks]) => ({
      key: name,
      name,
      tasks,
    }));
    if (sort === "project") return groups;
    if (sort === "deadline") {
      const sorted: typeof groups = [];
      for (const { task, group } of deadlineRows(groups)) {
        let target = sorted.find((g) => g.key === group.key);
        if (!target) {
          target = { ...group, tasks: [] };
          sorted.push(target);
        }
        target.tasks.push(task);
      }
      return sorted;
    }
    return priorityBands(
      groups.map((g) => ({
        ...g,
        tasks: g.tasks.map((t) => ({
          ...t,
          carriedOverWeeks: effectiveCarryOver(t.createdWeek, weekId, offSet),
        })),
      })),
      (g) => g.name,
    ).flatMap((band) =>
      band.groups.map((g) => ({
        ...g,
        key: `${band.priority ?? "none"}-${g.name}`,
      })),
    );
  };
  const doneGroups = groupByProject(done);
  const openGroups = groupByProject(open);
  const sums = minutesByProject(doc, weekId);
  const totalMinutes = sums.reduce((sum, s) => sum + s.minutes, 0);
  const maxMinutes = Math.max(1, ...sums.map((s) => s.minutes));
  const isOff = offSet.has(weekId);
  const { week, range } = weekLabel(weekId);

  const copyText = [
    `Weekly ${week} (${range})${isOff ? " — semaine off" : ""} — ${formatMinutes(totalMinutes)}`,
    `Temps : ${sums.map((s) => `${s.projectName} ${formatMinutes(s.minutes)}`).join(" · ") || "rien"}`,
    `Terminé : ${done.map((t) => `${t.projectName} — ${t.title}`).join(" ; ") || "rien"}`,
    `En cours : ${open.map((t) => `${t.projectName} — ${t.title}`).join(" ; ") || "rien"}`,
  ].join("\n");

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-1.5 md:mx-auto md:w-full md:max-w-xl">
        <div className="min-w-0 flex-1">
          <WeekNav weekId={weekId} basePath="/weekly" />
        </div>
        <TaskSortButton />
      </div>
      {isOff && (
        <p className="rounded-xl bg-warn-bg px-4 py-2 text-center text-sm font-medium text-warn-fg">
          Semaine off
        </p>
      )}
      <WeeklyCopyButton text={copyText} />

      <div className="flex flex-col gap-4 md:grid md:grid-cols-3 md:items-start">
        <Card className="gap-2 py-4">
          <CardHeader className="px-4">
            <CardTitle className="text-base">
              Temps — {formatMinutes(totalMinutes)}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-1 px-4 text-sm">
            {sums.length === 0 && (
              <p className="text-muted-foreground">Aucun temps.</p>
            )}
            {sums.map((s) => (
              <div
                key={s.projectName}
                className="flex items-center justify-between"
              >
                <span>{s.projectName}</span>
                <span className="flex items-center gap-2">
                  <span
                    className="inline-block h-1.5 rounded-full bg-primary/50"
                    style={{
                      width: `${Math.round(80 * (s.minutes / maxMinutes))}px`,
                    }}
                  />
                  <span className="font-mono">{formatMinutes(s.minutes)}</span>
                </span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="gap-2 py-4">
          <CardHeader className="px-4">
            <CardTitle className="text-base">Terminé ({done.length})</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2.5 px-4 text-sm">
            {done.length === 0 && (
              <p className="text-muted-foreground">Rien de terminé.</p>
            )}
            {doneGroups.map((group) => (
              <div key={group.key}>
                <div className="mb-0.5 text-[13px] font-semibold text-primary">
                  {group.name}
                </div>
                {group.tasks.map((t) => (
                  <p
                    key={t.id}
                    title={t.title}
                    className="flex items-center gap-2 py-0.5"
                  >
                    <Check className="size-3 shrink-0 text-primary" />
                    {t.priority && (
                      <span className="shrink-0 text-[10px] opacity-25">
                        {PRIORITY_EMOJI[t.priority]}
                      </span>
                    )}
                    <span className="truncate">{t.title}</span>
                  </p>
                ))}
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="gap-2 py-4">
          <CardHeader className="px-4">
            <CardTitle className="text-base">En cours ({open.length})</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2.5 px-4 text-sm">
            {open.length === 0 && (
              <p className="text-muted-foreground">Rien en cours.</p>
            )}
            {openGroups.map((group) => (
              <div key={group.key}>
                <div className="mb-0.5 text-[13px] font-semibold text-primary">
                  {group.name}
                </div>
                {group.tasks.map((t) => (
                  <p
                    key={t.id}
                    title={t.title}
                    className="flex items-center gap-2 py-0.5"
                  >
                    <span className="size-1 shrink-0 rounded-full bg-muted-foreground/60" />
                    {t.priority && (
                      <span className="shrink-0 text-[10px]">
                        {PRIORITY_EMOJI[t.priority]}
                      </span>
                    )}
                    <span className="truncate">{t.title}</span>
                    {t.deadline && (
                      <DeadlineBadge deadline={t.deadline} className="shrink-0" />
                    )}
                    {effectiveCarryOver(t.createdWeek, weekId, offSet) > 0 && (
                      <Badge className="shrink-0 border-none bg-warn-bg text-[11px] font-medium text-warn-fg">
                        ×{effectiveCarryOver(t.createdWeek, weekId, offSet)}
                      </Badge>
                    )}
                  </p>
                ))}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
