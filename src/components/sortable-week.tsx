"use client";

import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, ListPlus, NotebookPen } from "lucide-react";
import Link from "next/link";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { CardColumns } from "@/components/card-columns";
import { CopyListButton } from "@/components/copy-list-button";
import { ProjectLink } from "@/components/project-link";
import { setDragging } from "@/lib/drag-cursor";
import { projectAwareCollision } from "@/lib/dnd";
import { featureEnabled } from "@/lib/env/selectors";
import { mutations, useEnv } from "@/lib/env/store";
import type { TaskPriority } from "@/lib/env/types";
import { TaskItem } from "@/components/task-item";
import { ADD_TASK_EVENT } from "@/components/quick-add";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export type WeekTask = {
  id: string;
  title: string;
  done: boolean;
  recurring?: boolean;
  priority?: TaskPriority;
  deadline?: string;
  carriedOverWeeks: number;
};

export type WeekGroup = {
  projectId: string;
  projectName: string;
  tasks: WeekTask[];
};

// Dwell time over a foreign project before a task actually switches —
// deliberate friction so long in-project drags don't leak next door.
const CROSS_PROJECT_DELAY_MS = 600;

export function DragHandle(props: React.HTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      data-drag-handle
      aria-label="Réordonner"
      className="flex size-6 shrink-0 cursor-grab touch-none items-center justify-center text-muted-foreground/70 active:cursor-grabbing"
      {...props}
    >
      <GripVertical className="size-4" />
    </button>
  );
}

function SortableTaskRow({
  task,
  swipeable,
  projectName,
}: {
  task: WeekTask;
  swipeable: boolean;
  projectName: string;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: task.id });
  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        // The DragOverlay carries the visible copy; keep a faint placeholder.
        opacity: isDragging ? 0.3 : undefined,
      }}
    >
      <TaskItem
        id={task.id}
        title={task.title}
        done={task.done}
        recurring={task.recurring}
        priority={task.priority}
        deadline={task.deadline}
        carriedOverWeeks={task.carriedOverWeeks}
        projectName={projectName}
        swipeable={swipeable}
        handle={<DragHandle {...attributes} {...listeners} />}
      />
    </div>
  );
}

function SortableProjectCard({
  group,
  swipeable,
  accent,
  highlighted,
  previewTask,
  withSuivi,
}: {
  group: WeekGroup;
  swipeable: boolean;
  accent: boolean;
  highlighted: boolean;
  previewTask: WeekTask | null;
  withSuivi: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: group.projectId });
  const { setNodeRef: setDropRef } = useDroppable({
    id: `zone-${group.projectId}`,
  });

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.4 : undefined,
      }}
    >
      <Card
        className={
          highlighted
            ? "gap-2 py-4 ring-2 ring-primary/60 transition-shadow"
            : "gap-2 py-4 transition-shadow"
        }
      >
        <CardHeader className="flex items-center gap-1 px-4">
          <DragHandle {...attributes} {...listeners} />
          <CardTitle
            className={
              accent
                ? "flex-1 truncate text-base text-primary"
                : "flex-1 truncate text-base"
            }
          >
            <ProjectLink projectId={group.projectId} name={group.projectName} />
          </CardTitle>
          {accent && (
            <span className="text-xs text-muted-foreground">
              {group.tasks.filter((t) => !t.done).length} ouverte
              {group.tasks.filter((t) => !t.done).length > 1 ? "s" : ""}
            </span>
          )}
          {withSuivi && (
            <Link
              href={`/follow-up?p=${group.projectId}`}
              aria-label={`Suivi de ${group.projectName}`}
              className="flex size-7 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <NotebookPen className="size-4" />
            </Link>
          )}
          <CopyListButton
            title={group.projectName}
            items={() =>
              group.tasks.map((t) => ({ text: t.title, checked: t.done }))
            }
          />
          <button
            type="button"
            aria-label={`Ajouter une tâche dans ${group.projectName}`}
            onClick={() => {
              window.dispatchEvent(
                new CustomEvent(ADD_TASK_EVENT, {
                  detail: { project: group.projectName },
                }),
              );
            }}
            className="flex size-7 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <ListPlus className="size-4" />
          </button>
        </CardHeader>
        <CardContent ref={setDropRef} className="min-h-6 px-4">
          <SortableContext
            items={group.tasks.map((t) => t.id)}
            strategy={verticalListSortingStrategy}
          >
            {group.tasks.map((task) => (
              <SortableTaskRow
                key={task.id}
                task={task}
                swipeable={swipeable}
                projectName={group.projectName}
              />
            ))}
          </SortableContext>
          {previewTask && (
            <div className="my-1 flex min-h-10 items-center rounded-lg border border-dashed border-primary/60 bg-accent-soft px-3 text-sm text-muted-foreground">
              {previewTask.title}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export function SortableWeek({
  groups,
  swipeable = true,
  accent = false,
  maxColumns = 2,
  dndId = "projects-dnd",
}: {
  groups: WeekGroup[];
  swipeable?: boolean;
  accent?: boolean;
  maxColumns?: number;
  dndId?: string;
}) {
  const { doc, mutate } = useEnv();
  const withSuivi = !doc || featureEnabled(doc, "suivi");
  const [ordered, setOrdered] = useState(groups);
  const [syncedGroups, setSyncedGroups] = useState(groups);
  if (groups !== syncedGroups) {
    setSyncedGroups(groups);
    setOrdered(groups);
  }
  const [dragTask, setDragTask] = useState<string | null>(null);
  const [activeTask, setActiveTask] = useState<WeekTask | null>(null);
  const [activeCard, setActiveCard] = useState<WeekGroup | null>(null);
  const [cardTarget, setCardTarget] = useState<string | null>(null);
  const [pendingTarget, setPendingTarget] = useState<string | null>(null);
  const [confirmedTarget, setConfirmedTarget] = useState<string | null>(null);
  const orderedRef = useRef(ordered);
  useLayoutEffect(() => {
    orderedRef.current = ordered;
  }, [ordered]);
  const originProject = useRef<string | null>(null);
  const confirmedRef = useRef<string | null>(null);
  const crossTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
  );
  const collisionDetection = useMemo(() => {
    const projectIds = new Set(groups.map((g) => g.projectId));
    return projectAwareCollision((id) => projectIds.has(id));
  }, [groups]);

  function containerOf(id: string): string | null {
    if (id.startsWith("zone-")) return id.slice(5);
    if (orderedRef.current.some((g) => g.projectId === id)) return id;
    return (
      orderedRef.current.find((g) => g.tasks.some((t) => t.id === id))
        ?.projectId ?? null
    );
  }

  function clearPending() {
    if (crossTimer.current) clearTimeout(crossTimer.current);
    crossTimer.current = null;
    setPendingTarget(null);
  }

  function clearConfirmed() {
    confirmedRef.current = null;
    setConfirmedTarget(null);
  }

  function onDragStart(event: DragStartEvent) {
    setDragging(true);
    const id = String(event.active.id);
    const card = ordered.find((g) => g.projectId === id);
    if (card) {
      setDragTask(null);
      setActiveTask(null);
      setActiveCard(card);
      return;
    }
    setDragTask(id);
    setActiveTask(
      ordered.flatMap((g) => g.tasks).find((t) => t.id === id) ?? null,
    );
    originProject.current = containerOf(id);
  }

  function onDragOver(event: DragOverEvent) {
    if (activeCard) {
      const overId = event.over ? String(event.over.id) : null;
      return setCardTarget(
        overId && overId !== activeCard.projectId ? overId : null,
      );
    }
    if (!dragTask) return;
    const overId = event.over ? String(event.over.id) : null;
    const from = originProject.current;
    const to = overId ? containerOf(overId) : null;
    if (!to || to === from) {
      clearPending();
      clearConfirmed();
      return;
    }
    if (confirmedRef.current === to) {
      clearPending();
      return;
    }
    if (pendingTarget === to) return;
    clearPending();
    setPendingTarget(to);
    crossTimer.current = setTimeout(() => {
      // Dwell elapsed: arm the target — the actual move happens on drop,
      // so the dragged node never remounts mid-drag.
      confirmedRef.current = to;
      setConfirmedTarget(to);
      setPendingTarget(null);
      crossTimer.current = null;
    }, CROSS_PROJECT_DELAY_MS);
  }

  function onDragEnd(event: DragEndEvent) {
    setDragging(false);
    setActiveCard(null);
    setCardTarget(null);
    clearPending();
    const { active, over } = event;
    const activeId = String(active.id);

    // Project card reordering.
    if (!dragTask) {
      if (!over || active.id === over.id) return;
      const oldIndex = ordered.findIndex((g) => g.projectId === activeId);
      const newIndex = ordered.findIndex(
        (g) => g.projectId === String(over.id),
      );
      if (oldIndex === -1 || newIndex === -1) return;
      const next = arrayMove(ordered, oldIndex, newIndex);
      setOrdered(next);
      mutate((doc) =>
        mutations.reorderProjects(doc, next.map((g) => g.projectId)),
      );
      return;
    }

    // Task drop.
    const taskId = dragTask;
    setDragTask(null);
    setActiveTask(null);
    const confirmed = confirmedRef.current;
    clearConfirmed();
    const container = orderedRef.current.find((g) =>
      g.tasks.some((t) => t.id === taskId),
    );
    if (!container) return;

    // Cross-project move, armed by the dwell delay.
    if (confirmed && confirmed !== container.projectId) {
      const target = orderedRef.current.find((g) => g.projectId === confirmed);
      if (!target) return;
      const targetIds = target.tasks.map((t) => t.id);
      let insertAt = targetIds.length;
      if (over) {
        const idx = targetIds.indexOf(String(over.id));
        if (idx !== -1) insertAt = idx;
      }
      targetIds.splice(insertAt, 0, taskId);
      mutate((doc) => mutations.moveTask(doc, taskId, confirmed, targetIds));
      originProject.current = null;
      return;
    }

    // In-container reorder.
    let tasks = container.tasks;
    if (over) {
      const overId = String(over.id);
      const overIndex = tasks.findIndex((t) => t.id === overId);
      const activeIndex = tasks.findIndex((t) => t.id === taskId);
      if (overIndex !== -1 && activeIndex !== -1 && overIndex !== activeIndex) {
        tasks = arrayMove(tasks, activeIndex, overIndex);
        setOrdered(
          orderedRef.current.map((g) =>
            g.projectId === container.projectId ? { ...g, tasks } : g,
          ),
        );
        mutate((doc) => mutations.reorderTasks(doc, tasks.map((t) => t.id)));
      }
    }
    originProject.current = null;
  }

  return (
    <DndContext
      id={dndId}
      sensors={sensors}
      collisionDetection={collisionDetection}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={() => {
        setDragging(false);
        clearPending();
        clearConfirmed();
        setActiveCard(null);
        setCardTarget(null);
        setDragTask(null);
        setActiveTask(null);
        setOrdered(groups);
      }}
    >
      <SortableContext
        items={ordered.map((g) => g.projectId)}
        // Cards vary in height, so the built-in strategies scale and shove
        // them around; the overlay and the outlined target carry the hint.
        strategy={() => null}
      >
        <CardColumns
          items={ordered}
          maxColumns={maxColumns}
          weight={(group) => 1 + group.tasks.length}
        >
          {(group) => (
            <SortableProjectCard
              key={group.projectId}
              group={group}
              swipeable={swipeable}
              accent={accent}
              highlighted={
                pendingTarget === group.projectId ||
                confirmedTarget === group.projectId ||
                cardTarget === group.projectId
              }
              previewTask={
                confirmedTarget === group.projectId ? activeTask : null
              }
              withSuivi={withSuivi}
            />
          )}
        </CardColumns>
      </SortableContext>
      <DragOverlay dropAnimation={null}>
        {activeCard ? (
          <div className="flex min-h-10 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-semibold shadow-lg">
            <GripVertical className="size-4 text-muted-foreground/70" />
            {activeCard.projectName}
          </div>
        ) : activeTask ? (
          <div className="flex min-h-10 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm shadow-lg">
            <GripVertical className="size-4 text-muted-foreground/70" />
            {activeTask.title}
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
