"use client";

import { useDayDrop, useTaskDrag } from "@/components/calendar-dnd";
import { DEADLINE_TONE } from "@/components/deadline-badge";
import type { TaskView } from "@/lib/env/selectors";
import { monthName, monthWeeks } from "@/lib/calendar";
import { dayTone, taskTone } from "@/lib/deadline";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["L", "M", "M", "J", "V", "S", "D"];
const MAX_CHIPS = 3;

// Month grid of the deadline calendar. The full variant lists task chips
// per day (dots on narrow screens), the mini one only tints busy days.
export function CalendarMonth({
  month,
  byDate,
  today,
  selected,
  onPickDay,
  onPickMonth,
  mini = false,
}: {
  month: string;
  byDate: Map<string, TaskView[]>;
  today: string;
  selected?: string | null;
  onPickDay: (day: string) => void;
  onPickMonth?: (month: string) => void;
  mini?: boolean;
}) {
  const monthPrefix = month.slice(0, 7);
  return (
    <div>
      {onPickMonth && (
        <button
          type="button"
          onClick={() => onPickMonth(month)}
          className="mb-1 rounded-md px-1 text-sm font-semibold hover:bg-muted"
        >
          {monthName(month)}
        </button>
      )}
      <div
        className={cn(
          "grid grid-cols-7",
          mini ? "gap-0.5 text-[11px]" : "gap-1 text-xs",
        )}
      >
        {WEEKDAYS.map((day, i) => (
          <div key={i} className="text-center text-muted-foreground">
            {day}
          </div>
        ))}
        {monthWeeks(month)
          .flat()
          .map((day) => {
            const inMonth = day.startsWith(monthPrefix);
            const tasks = byDate.get(day) ?? [];
            if (mini) {
              return (
                <button
                  key={day}
                  type="button"
                  disabled={!inMonth}
                  onClick={() => onPickDay(day)}
                  className={cn(
                    "aspect-square rounded-md text-center",
                    !inMonth && "invisible",
                    tasks.length > 0
                      ? DEADLINE_TONE[dayTone(tasks, today)]
                      : "hover:bg-muted",
                    day === today && "ring-1 ring-primary",
                  )}
                >
                  {Number(day.slice(8))}
                </button>
              );
            }
            return (
              <MonthDay
                key={day}
                day={day}
                tasks={tasks}
                today={today}
                inMonth={inMonth}
                selected={day === selected}
                onPick={() => onPickDay(day)}
              />
            );
          })}
      </div>
    </div>
  );
}

// A full-size day cell: a drop target, whose chips can be dragged to
// another day.
function MonthDay({
  day,
  tasks,
  today,
  inMonth,
  selected,
  onPick,
}: {
  day: string;
  tasks: TaskView[];
  today: string;
  inMonth: boolean;
  selected: boolean;
  onPick: () => void;
}) {
  const { isOver, setNodeRef } = useDayDrop(day);
  return (
    <button
      ref={setNodeRef}
      type="button"
      onClick={onPick}
      className={cn(
        "flex min-h-14 flex-col items-stretch gap-0.5 overflow-hidden rounded-lg border p-1 text-left md:min-h-20",
        !inMonth && "opacity-40",
        selected || isOver
          ? "border-primary bg-accent-soft"
          : "border-border hover:bg-muted",
      )}
    >
      <span
        className={cn(
          "self-start rounded-full px-1 font-mono",
          day === today && "bg-primary text-primary-foreground",
        )}
      >
        {Number(day.slice(8))}
      </span>
      <span className="flex flex-wrap gap-0.5 md:hidden">
        {tasks.map((task) => (
          <span
            key={task.id}
            className={cn(
              "size-1.5 rounded-full",
              DEADLINE_TONE[taskTone(task, today)],
              "bg-current",
            )}
          />
        ))}
      </span>
      {tasks.slice(0, MAX_CHIPS).map((task) => (
        <MonthChip key={task.id} task={task} day={day} today={today} />
      ))}
      {tasks.length > MAX_CHIPS && (
        <span className="hidden px-1 text-[11px] text-muted-foreground md:block">
          +{tasks.length - MAX_CHIPS}
        </span>
      )}
    </button>
  );
}

function MonthChip({
  task,
  day,
  today,
}: {
  task: TaskView;
  day: string;
  today: string;
}) {
  const { listeners, setNodeRef, isDragging } = useTaskDrag(task, day);
  return (
    <span
      ref={setNodeRef}
      {...listeners}
      title={`${task.projectName} ${task.title}`}
      className={cn(
        "hidden cursor-grab truncate rounded px-1 text-[11px] md:block",
        DEADLINE_TONE[taskTone(task, today)],
        isDragging && "opacity-40",
      )}
    >
      {task.title}
    </span>
  );
}
