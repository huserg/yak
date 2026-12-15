"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { CalendarDnd } from "@/components/calendar-dnd";
import { CalendarMonth } from "@/components/calendar-month";
import { CalendarWeek } from "@/components/calendar-week";
import { Chip } from "@/components/chip";
import type { WeekGroup } from "@/components/sortable-week";
import { TaskItem } from "@/components/task-item";
import { Card, CardContent } from "@/components/ui/card";
import {
  type CalendarFormat,
  calendarRange,
  groupByDate,
  periodLabel,
  shiftAnchor,
  withOverdueToday,
  yearMonths,
} from "@/lib/calendar";
import {
  offWeeksSet,
  type TaskView,
  tasksWithDeadline,
} from "@/lib/env/selectors";
import { useEnv } from "@/lib/env/store";
import { dayTitle } from "@/lib/labels";
import { useCalendarFormat } from "@/lib/local-pref";
import { currentWeekId, effectiveCarryOver, todayISO } from "@/lib/week";

const FORMATS: { value: CalendarFormat; label: string }[] = [
  { value: "week", label: "Semaine" },
  { value: "month", label: "Mois" },
  { value: "year", label: "Année" },
];

// Deadline sort view: open and done tasks placed on their deadline, browsed
// by week, month or year independently of the viewed week. Week and month
// repeat the open overdue tasks on today. Those overdue before the shown
// period, when today is not on it, and the week's undated tasks frame it.
export function DeadlineCalendar({ groups }: { groups: WeekGroup[] }) {
  const { doc } = useEnv();
  const [format, setFormat] = useCalendarFormat();
  const today = todayISO();
  const [anchor, setAnchor] = useState(today);
  const [selected, setSelected] = useState<string | null>(today);
  if (!doc) return null;

  const offSet = offWeeksSet(doc);
  const currentWeek = currentWeekId();
  const tasks = tasksWithDeadline(doc).sort(
    (a, b) => Number(a.status === "done") - Number(b.status === "done"),
  );
  const byDate = groupByDate(tasks);
  const withReminders = withOverdueToday(byDate, today);
  const { start, end } = calendarRange(anchor, format);
  const remindedToday = format !== "year" && start <= today && today <= end;
  const overdue = tasks
    .filter(
      (t) =>
        !remindedToday &&
        t.status === "todo" &&
        t.deadline! < today &&
        t.deadline! < start,
    )
    .sort((a, b) => a.deadline!.localeCompare(b.deadline!));
  const undated = groups.flatMap((group) =>
    group.tasks
      .filter((t) => !t.done && !t.deadline)
      .map((task) => ({ task, group })),
  );

  function row(task: TaskView) {
    const done = task.status === "done";
    return (
      <TaskItem
        key={task.id}
        id={task.id}
        title={task.title}
        done={done}
        recurring={task.recurring}
        priority={task.priority}
        deadline={task.deadline}
        carriedOverWeeks={
          done ? 0 : effectiveCarryOver(task.createdWeek, currentWeek, offSet)
        }
        projectTag={task.projectName}
        projectId={task.projectId}
        projectName={task.projectName}
        swipeable={!done}
      />
    );
  }

  function navigate(step: 1 | -1) {
    setAnchor(shiftAnchor(anchor, format, step));
    setSelected(null);
  }

  function openMonth(day: string, pick: string | null) {
    setFormat("month");
    setAnchor(day);
    setSelected(pick);
  }

  return (
    <div className="flex flex-col gap-4">
      {overdue.length > 0 && (
        <Card className="gap-1 py-3">
          <CardContent className="px-4">
            <div className="mb-0.5 text-xs font-medium text-destructive">
              En retard
            </div>
            {overdue.map(row)}
          </CardContent>
        </Card>
      )}

      <Card className="gap-3 py-4">
        <CardContent className="flex flex-col gap-3 px-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Période précédente"
                onClick={() => navigate(-1)}
                className="flex size-8 items-center justify-center rounded-full hover:bg-muted"
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                title="Revenir à aujourd'hui"
                onClick={() => {
                  setAnchor(today);
                  setSelected(today);
                }}
                className="rounded-lg px-1.5 text-sm font-semibold first-letter:uppercase hover:bg-muted"
              >
                {periodLabel(anchor, format)}
              </button>
              <button
                type="button"
                aria-label="Période suivante"
                onClick={() => navigate(1)}
                className="flex size-8 items-center justify-center rounded-full hover:bg-muted"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
            <div role="radiogroup" aria-label="Format" className="flex gap-1">
              {FORMATS.map((f) => (
                <Chip
                  key={f.value}
                  selected={format === f.value}
                  onClick={() => setFormat(f.value)}
                  className="px-2.5 py-1 text-xs"
                >
                  {f.label}
                </Chip>
              ))}
            </div>
          </div>

          <CalendarDnd>
            {format === "week" && (
              <CalendarWeek
                anchor={anchor}
                byDate={withReminders}
                today={today}
              />
            )}

            {format === "month" && (
              <>
                <CalendarMonth
                  month={anchor}
                  byDate={withReminders}
                  today={today}
                  selected={selected}
                  onPickDay={setSelected}
                />
                {selected && (
                  <div>
                    <div className="text-xs font-medium text-muted-foreground">
                      {dayTitle(selected)}
                    </div>
                    {(withReminders.get(selected) ?? []).map(row)}
                    {!withReminders.has(selected) && (
                      <p className="py-2 text-[13px] text-muted-foreground">
                        Aucune deadline.
                      </p>
                    )}
                  </div>
                )}
              </>
            )}
          </CalendarDnd>

          {format === "year" && (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {yearMonths(anchor).map((month) => (
                <CalendarMonth
                  key={month}
                  mini
                  month={month}
                  byDate={byDate}
                  today={today}
                  onPickDay={(day) => openMonth(day, day)}
                  onPickMonth={(m) => openMonth(m, null)}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {undated.length > 0 && (
        <Card className="gap-1 py-3">
          <CardContent className="px-4">
            <div className="mb-0.5 text-xs font-medium text-muted-foreground">
              Sans deadline
            </div>
            {undated.map(({ task, group }) => (
              <TaskItem
                key={task.id}
                id={task.id}
                title={task.title}
                done={false}
                recurring={task.recurring}
                priority={task.priority}
                carriedOverWeeks={task.carriedOverWeeks}
                projectTag={group.projectName}
                projectId={group.projectId}
                projectName={group.projectName}
              />
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
