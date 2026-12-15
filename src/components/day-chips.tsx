"use client";

import { useDroppable } from "@dnd-kit/core";
import Link from "next/link";
import { cn } from "@/lib/utils";

const DAY_LABELS = ["LU", "MA", "ME", "JE", "VE", "SA", "DI"];

function chipClass(date: string, selected: string, today: string, over = false) {
  return cn(
    "flex min-w-0 flex-1 flex-col items-center rounded-full border py-1.5 text-xs transition-colors",
    date === selected
      ? "border-primary bg-primary text-primary-foreground"
      : "border-border text-muted-foreground hover:bg-muted",
    date === today && date !== selected && "border-primary/50",
    over && "border-primary bg-accent-soft text-foreground",
  );
}

// Droppable variant used on /temps: a dragged time entry can land on any
// day of the week, including empty ones. Requires an enclosing DndContext.
function DroppableDayChip(props: {
  date: string;
  label: string;
  href: string;
  selected: string;
  today: string;
}) {
  const { isOver, setNodeRef } = useDroppable({ id: `chip-${props.date}` });
  return (
    <Link
      ref={setNodeRef}
      href={props.href}
      className={chipClass(props.date, props.selected, props.today, isOver)}
    >
      <span className="font-semibold">{props.label}</span>
      <span>{props.date.slice(8, 10)}</span>
    </Link>
  );
}

export function DayChips({
  dates,
  selected,
  basePath,
  weekId,
  today,
  droppable,
}: {
  dates: string[];
  selected: string;
  basePath: string;
  weekId: string;
  today: string;
  droppable?: boolean;
}) {
  return (
    <div className="flex gap-1">
      {dates.map((date, i) =>
        droppable ? (
          <DroppableDayChip
            key={date}
            date={date}
            label={DAY_LABELS[i]}
            href={`${basePath}?w=${weekId}&d=${date}`}
            selected={selected}
            today={today}
          />
        ) : (
          <Link
            key={date}
            href={`${basePath}?w=${weekId}&d=${date}`}
            className={chipClass(date, selected, today)}
          >
            <span className="font-semibold">{DAY_LABELS[i]}</span>
            <span>{date.slice(8, 10)}</span>
          </Link>
        ),
      )}
    </div>
  );
}
