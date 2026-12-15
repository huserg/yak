"use client";

import { Check } from "lucide-react";
import { useEffect, useRef } from "react";
import { useDayDrop, useTaskDrag } from "@/components/calendar-dnd";
import { DEADLINE_TONE, DeadlineButton } from "@/components/deadline-badge";
import { ProjectLink } from "@/components/project-link";
import { useToggleTask } from "@/components/task-item";
import type { TaskView } from "@/lib/env/selectors";
import { mutations, useEnv } from "@/lib/env/store";
import { weekDays } from "@/lib/calendar";
import { taskTone } from "@/lib/deadline";
import { PRIORITY_EMOJI } from "@/lib/priority";
import { cn } from "@/lib/utils";

const DAY_FMT = new Intl.DateTimeFormat("fr-CH", {
  weekday: "short",
  day: "numeric",
  timeZone: "UTC",
});

// Week format of the deadline calendar: one column per day, kanban style.
// Narrow screens scroll the columns sideways, snapping day by day, and
// open on today's column.
export function CalendarWeek({
  anchor,
  byDate,
  today,
}: {
  anchor: string;
  byDate: Map<string, TaskView[]>;
  today: string;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const days = weekDays(anchor);
  const todayIndex = days.indexOf(today);

  useEffect(() => {
    const el = scroller.current;
    const column = el?.children[todayIndex] as HTMLElement | undefined;
    if (el) el.scrollLeft = column ? column.offsetLeft - el.offsetLeft - 16 : 0;
  }, [todayIndex, anchor]);

  return (
    <div
      ref={scroller}
      className="-mx-4 grid snap-x scroll-px-4 auto-cols-[minmax(8.5rem,1fr)] grid-flow-col gap-1.5 overflow-x-auto px-4 pt-px pb-1"
    >
      {days.map((day) => (
        <DayColumn
          key={day}
          day={day}
          tasks={byDate.get(day) ?? []}
          today={today}
        />
      ))}
    </div>
  );
}

function DayColumn({
  day,
  tasks,
  today,
}: {
  day: string;
  tasks: TaskView[];
  today: string;
}) {
  const { isOver, setNodeRef } = useDayDrop(day);
  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex min-h-40 snap-start flex-col gap-1.5 rounded-xl bg-muted/50 p-1.5",
        day === today && "ring-1 ring-primary",
        isOver && "bg-accent-soft ring-2 ring-primary",
      )}
    >
      <div
        className={cn(
          "px-0.5 text-xs font-medium first-letter:uppercase",
          day === today ? "text-primary" : "text-muted-foreground",
        )}
      >
        {DAY_FMT.format(new Date(`${day}T00:00:00Z`))}
      </div>
      {tasks.map((task) => (
        <WeekCard key={task.id} task={task} day={day} today={today} />
      ))}
    </div>
  );
}

function WeekCard({
  task,
  day,
  today,
}: {
  task: TaskView;
  day: string;
  today: string;
}) {
  const { mutate } = useEnv();
  const toggleTask = useToggleTask();
  const { listeners, setNodeRef, isDragging } = useTaskDrag(task, day);
  const done = task.status === "done";
  return (
    <div
      ref={setNodeRef}
      {...listeners}
      data-task-id={task.id}
      className={cn(
        "flex cursor-grab flex-col gap-1 rounded-lg p-1.5 text-xs",
        DEADLINE_TONE[taskTone(task, today)],
        isDragging && "opacity-40",
      )}
    >
      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-label={task.title}
          onClick={() =>
            toggleTask({
              id: task.id,
              title: task.title,
              done,
              projectName: task.projectName,
            })
          }
          className={cn(
            "flex size-3.5 shrink-0 items-center justify-center rounded-[4px] border",
            done
              ? "border-primary bg-primary text-primary-foreground"
              : "border-current bg-card/60",
          )}
        >
          {done && <Check className="size-2.5" strokeWidth={3} />}
        </button>
        <ProjectLink
          projectId={task.projectId}
          name={task.projectName}
          className="min-w-0 flex-1 text-[11px] font-bold"
        />
        {task.priority && (
          <span className="text-[10px]">{PRIORITY_EMOJI[task.priority]}</span>
        )}
      </div>
      <div className="flex items-end gap-0.5">
        <span className="line-clamp-3 flex-1 break-words" title={task.title}>
          {task.title}
        </span>
        <DeadlineButton
          iconOnly
          deadline={task.deadline}
          done={done}
          onChange={(value) =>
            mutate((doc) => mutations.setTaskDeadline(doc, task.id, value))
          }
        />
      </div>
    </div>
  );
}
