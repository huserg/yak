"use client";

import {
  DndContext,
  DragOverlay,
  PointerSensor,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { GripVertical } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { DayChips } from "@/components/day-chips";
import { DragHandle } from "@/components/sortable-week";
import { TimeQuickAdd } from "@/components/time-quick-add";
import { TimeEntryRow } from "@/components/time-entry-row";
import { TimeSheetButton } from "@/components/time-sheet-button";
import { TimerCard } from "@/components/timer";
import { WeekNav } from "@/components/week-nav";
import { setDragging } from "@/lib/drag-cursor";
import {
  knownProjects,
  projectById,
  timeEntriesForWeek,
  type EntryView,
} from "@/lib/env/selectors";
import { mutations, useEnv } from "@/lib/env/store";
import { formatMinutes } from "@/lib/format";
import { dayTitle } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { currentWeekId, todayISO, weekDates } from "@/lib/week";

// A time entry dragged by its handle can land on a day section or on a day
// chip (the only target for days without entries yet).
function DraggableTimeRow({ entry }: { entry: EntryView }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: entry.id,
  });
  return (
    <div ref={setNodeRef} style={{ opacity: isDragging ? 0.3 : undefined }}>
      <TimeEntryRow
        id={entry.id}
        rawText={entry.rawText}
        minutes={entry.minutes}
        projectId={entry.projectId}
        projectName={entry.projectName}
        label={entry.label}
        handle={<DragHandle {...attributes} {...listeners} />}
      />
    </div>
  );
}

function DayDropSection({
  date,
  total,
  children,
}: {
  date: string;
  total: number;
  children: React.ReactNode;
}) {
  const { isOver, setNodeRef } = useDroppable({ id: `sec-${date}` });
  return (
    <section
      ref={setNodeRef}
      // Card surface so the swipeable rows (bg-card) and their drag handles
      // sit on one seamless block, in dark mode too.
      className={cn(
        "rounded-2xl bg-card px-4 py-3 transition-shadow",
        isOver && "ring-2 ring-primary/40",
      )}
    >
      <h2 className="flex items-baseline justify-between pb-1 text-sm font-semibold">
        <span>{dayTitle(date)}</span>
        <span className="font-mono text-muted-foreground">
          {formatMinutes(total)}
        </span>
      </h2>
      {children}
    </section>
  );
}

export function TempsScreen() {
  const { doc, mutate } = useEnv();
  const params = useSearchParams();
  const [activeId, setActiveId] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
  );
  if (!doc) return null;

  const today = todayISO();
  const weekId = params.get("w") ?? currentWeekId();
  const dates = weekDates(weekId);
  const requested = params.get("d");
  const selected =
    requested && dates.includes(requested)
      ? requested
      : dates.includes(today)
        ? today
        : dates[0];

  const entries = timeEntriesForWeek(doc, weekId);
  const projects = knownProjects(doc);
  const timer = doc.runningTimer;
  const active = activeId ? entries.find((e) => e.id === activeId) : null;

  const byDate = new Map<string, EntryView[]>();
  for (const entry of entries) {
    const list = byDate.get(entry.date) ?? [];
    list.push(entry);
    byDate.set(entry.date, list);
  }

  function endDrag(event: DragEndEvent) {
    setDragging(false);
    setActiveId(null);
    const over = event.over ? String(event.over.id) : null;
    if (!over) return;
    const date = over.startsWith("chip-")
      ? over.slice(5)
      : over.startsWith("sec-")
        ? over.slice(4)
        : null;
    if (!date) return;
    const id = String(event.active.id);
    mutate((doc) => mutations.moveTimeEntry(doc, id, date));
  }

  return (
    <DndContext
      sensors={sensors}
      // The dragged row's rect is wide, so rect intersection would keep
      // matching the origin section; the drop target is where the pointer is.
      collisionDetection={pointerWithin}
      onDragStart={(e) => {
        setDragging(true);
        setActiveId(String(e.active.id));
      }}
      onDragEnd={endDrag}
      onDragCancel={() => {
        setDragging(false);
        setActiveId(null);
      }}
    >
      <div className="flex flex-col gap-4 md:grid md:grid-cols-[400px_1fr] md:items-start md:gap-x-8">
        <div className="flex min-w-0 flex-col gap-4 md:sticky md:top-16 md:col-start-1 md:self-start">
          <WeekNav weekId={weekId} basePath="/temps" />
          <DayChips
            dates={dates}
            selected={selected}
            basePath="/temps"
            weekId={weekId}
            today={today}
            droppable
          />
          {timer ? (
            <TimerCard
              timer={timer}
              projectName={projectById(doc, timer.projectId)?.name ?? "?"}
            />
          ) : (
            <TimeSheetButton date={selected} projects={projects} />
          )}
          <TimeQuickAdd date={selected} />
        </div>
        {/* Grid items default to min-width:auto, so the nowrap rows below would
            size the column to their full text and push the page into a
            horizontal scroll: min-w-0 lets the track shrink and the labels
            truncate. */}
        <div className="flex min-w-0 flex-col gap-4 md:col-start-2">
          {dates
            .filter((date) => byDate.has(date))
            .map((date) => {
              const dayEntries = byDate.get(date)!;
              const total = dayEntries.reduce((sum, e) => sum + e.minutes, 0);
              return (
                <DayDropSection key={date} date={date} total={total}>
                  {dayEntries.map((entry) => (
                    <DraggableTimeRow key={entry.id} entry={entry} />
                  ))}
                </DayDropSection>
              );
            })}
        </div>
      </div>
      <DragOverlay dropAnimation={null}>
        {active && (
          <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-2 py-1.5 text-sm shadow-lg">
            <GripVertical className="size-4 text-muted-foreground/70" />
            <span className="font-mono">{formatMinutes(active.minutes)}</span>
            <span className="font-medium">{active.projectName}</span>
            {active.label && (
              <span className="truncate text-muted-foreground">
                {active.label}
              </span>
            )}
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
