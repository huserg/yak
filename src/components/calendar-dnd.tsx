"use client";

import {
  DndContext,
  type DragEndEvent,
  DragOverlay,
  MouseSensor,
  pointerWithin,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { type ReactNode, useState } from "react";
import { setDragging } from "@/lib/drag-cursor";
import type { TaskView } from "@/lib/env/selectors";
import { mutations, useEnv } from "@/lib/env/store";

type DragData = { task: TaskView };

// Drops a task on a calendar day to move its deadline there. Touch needs a
// long press so the week columns still scroll sideways.
export function CalendarDnd({ children }: { children: ReactNode }) {
  const { mutate } = useEnv();
  const [active, setActive] = useState<TaskView | null>(null);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 250, tolerance: 5 },
    }),
  );

  function end(event: DragEndEvent) {
    setDragging(false);
    setActive(null);
    const task = (event.active.data.current as DragData).task;
    const day = event.over?.data.current?.day as string | undefined;
    if (day && day !== task.deadline) {
      mutate((doc) => mutations.setTaskDeadline(doc, task.id, day));
    }
  }

  return (
    <DndContext
      id="calendar-dnd"
      sensors={sensors}
      collisionDetection={pointerWithin}
      onDragStart={(event) => {
        setDragging(true);
        setActive((event.active.data.current as DragData).task);
      }}
      onDragEnd={end}
      onDragCancel={() => {
        setDragging(false);
        setActive(null);
      }}
    >
      {children}
      <DragOverlay dropAnimation={null}>
        {active && (
          <div className="max-w-48 truncate rounded-lg border border-border bg-card px-2 py-1 text-xs shadow-lg">
            {active.title}
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}

// The day is part of the id because an overdue task also shows on today.
export function useTaskDrag(task: TaskView, day: string) {
  const data: DragData = { task };
  return useDraggable({ id: `${day}:${task.id}`, data });
}

export function useDayDrop(day: string) {
  return useDroppable({ id: `day-${day}`, data: { day } });
}
