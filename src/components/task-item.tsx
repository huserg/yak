"use client";

import { Check, Circle, Repeat } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { DeadlineButton } from "@/components/deadline-badge";
import { ProjectLink } from "@/components/project-link";
import { ADD_TIME_EVENT } from "@/components/quick-add";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { mutations, useEnv } from "@/lib/env/store";
import type { TaskPriority } from "@/lib/env/types";
import { PRIORITY_CYCLE, PRIORITY_EMOJI, PRIORITY_LABEL } from "@/lib/priority";
import { cn } from "@/lib/utils";

// Task row: swipe right = done, swipe left = delete, double-click = edit
// title. Marking a task done offers a quick time entry for its project.

// Clicking the priority dot cycles it locally and only commits after a
// quiet delay, so in the priority listing the row does not jump to another
// band between two clicks of the same cycling gesture.
const PRIORITY_COMMIT_DELAY_MS = 1200;

// Ticks or unticks a task. Marking it done offers a quick time entry for
// its project.
export function useToggleTask() {
  const { mutate } = useEnv();
  return (task: {
    id: string;
    title: string;
    done: boolean;
    projectName?: string;
  }) => {
    mutate((doc) => mutations.toggleTask(doc, task.id));
    if (!task.done && task.projectName) {
      window.dispatchEvent(
        new CustomEvent(ADD_TIME_EVENT, {
          // The task title lands as the entry's label, ready to adjust.
          detail: { project: task.projectName, label: task.title },
        }),
      );
    }
  };
}

export function TaskItem({
  id,
  title,
  done,
  recurring,
  priority,
  deadline,
  carriedOverWeeks,
  projectTag,
  projectId,
  projectName,
  swipeable = true,
  handle,
}: {
  id: string;
  title: string;
  done: boolean;
  recurring?: boolean;
  priority?: TaskPriority;
  deadline?: string;
  carriedOverWeeks: number;
  projectTag?: string;
  // With an id the tag links to the project page.
  projectId?: string;
  projectName?: string;
  swipeable?: boolean;
  handle?: React.ReactNode;
}) {
  const { mutate, mutateWithResult } = useEnv();
  const toggleTask = useToggleTask();
  const [dx, setDx] = useState(0);
  // The swipe distance also lives in a ref: onPointerUp can fire before the
  // last onPointerMove's state update is committed, and must not lose the
  // gesture (fast swipes were occasionally dropped).
  const dxRef = useRef(0);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(title);
  const drag = useRef<{ startX: number; active: boolean } | null>(null);

  const [pendingPriority, setPendingPriority] = useState<{
    value: TaskPriority | undefined;
  } | null>(null);
  const priorityTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const commitPriority = useRef<() => void>(() => {});
  const shownPriority = pendingPriority ? pendingPriority.value : priority;

  // Refreshed after every render so the timer and the unmount cleanup both
  // commit the latest pending value against the latest committed priority.
  useEffect(() => {
    commitPriority.current = () => {
      if (priorityTimer.current) {
        clearTimeout(priorityTimer.current);
        priorityTimer.current = null;
      }
      if (!pendingPriority) return;
      const value = pendingPriority.value;
      if (value !== priority) {
        mutate((doc) => mutations.setTaskPriority(doc, id, value));
      }
    };
  });

  // A pending value must survive the row unmounting before the delay ends.
  useEffect(() => () => commitPriority.current(), []);

  function clickPriority() {
    const next =
      PRIORITY_CYCLE[
        (PRIORITY_CYCLE.indexOf(shownPriority) + 1) % PRIORITY_CYCLE.length
      ];
    setPendingPriority({ value: next });
    if (priorityTimer.current) clearTimeout(priorityTimer.current);
    priorityTimer.current = setTimeout(() => {
      commitPriority.current();
      setPendingPriority(null);
    }, PRIORITY_COMMIT_DELAY_MS);
  }

  function markDone() {
    toggleTask({ id, title, done, projectName });
  }

  function onPointerDown(e: React.PointerEvent) {
    if (!swipeable || editing) return;
    if ((e.target as HTMLElement).closest("[data-drag-handle]")) return;
    drag.current = { startX: e.clientX, active: true };
  }
  function onPointerMove(e: React.PointerEvent) {
    if (!drag.current?.active) return;
    const d = Math.max(-140, Math.min(140, e.clientX - drag.current.startX));
    if (Math.abs(d) > 8) {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
    dxRef.current = d;
    setDx(d);
  }
  function onPointerUp() {
    if (!drag.current) return;
    const d = dxRef.current;
    drag.current = null;
    dxRef.current = 0;
    setDx(0);
    if (d > 80) markDone();
    else if (d < -80) mutate((doc) => mutations.deleteTask(doc, id));
  }

  function submitRename() {
    const value = draft.trim();
    if (!value || value === title) {
      setEditing(false);
      setDraft(title);
      return;
    }
    mutateWithResult((doc) => mutations.renameTask(doc, id, value));
    setEditing(false);
  }

  const tagClass = cn(
    "shrink-0 text-sm font-bold",
    done ? "text-muted-foreground" : "text-primary",
  );

  return (
    <div
      data-task-id={id}
      className="relative touch-pan-y overflow-hidden rounded-lg select-none"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      {swipeable && dx !== 0 && (
        <div
          className={cn(
            "absolute inset-0 flex items-center px-3.5 text-[13px] font-semibold",
            dx >= 0
              ? "justify-start bg-primary text-primary-foreground"
              : "justify-end bg-destructive text-white",
          )}
        >
          {dx >= 0 ? "✓ Fait" : "Supprimer"}
        </div>
      )}
      <div
        className="relative flex min-h-12 items-center gap-2.5 bg-card py-1"
        style={{
          transform: `translateX(${dx}px)`,
          transition: dx !== 0 ? "none" : "transform 0.2s",
        }}
      >
        {handle}
        <button
          type="button"
          aria-label={title}
          onClick={markDone}
          className={cn(
            "flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border-[1.5px] transition-colors",
            done
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-transparent",
          )}
        >
          {done && <Check className="size-3" strokeWidth={3} />}
        </button>
        {projectTag && projectId ? (
          <ProjectLink projectId={projectId} name={projectTag} className={tagClass} />
        ) : projectTag ? (
          <span className={tagClass}>{projectTag}</span>
        ) : null}
        {editing ? (
          <Input
            value={draft}
            autoFocus
            onChange={(e) => setDraft(e.target.value)}
            onBlur={submitRename}
            onKeyDown={(e) => {
              if (e.key === "Enter") submitRename();
              if (e.key === "Escape") {
                setEditing(false);
                setDraft(title);
              }
            }}
            className="h-8 flex-1"
          />
        ) : (
          <span
            onDoubleClick={() => {
              setDraft(title);
              setEditing(true);
            }}
            title="Double-clic pour modifier"
            className={cn(
              "flex-1 text-sm",
              done && "text-muted-foreground line-through",
            )}
          >
            {title}
          </span>
        )}
        {recurring && (
          <button
            type="button"
            title="Tâche hebdomadaire — cliquer pour retirer la récurrence"
            aria-label="Retirer la récurrence"
            onClick={() => mutate((doc) => mutations.toggleRecurring(doc, id))}
            className="flex size-6 shrink-0 items-center justify-center rounded-full text-primary hover:bg-muted"
          >
            <Repeat className="size-3.5" />
          </button>
        )}
        <DeadlineButton
          deadline={deadline}
          done={done}
          onChange={(value) =>
            mutate((doc) => mutations.setTaskDeadline(doc, id, value))
          }
        />
        {/* Fixed trailing columns so priorities and carry-over badges line
            up across rows even when one of them is absent. */}
        {(!done || shownPriority) && (
          <button
            type="button"
            title={
              shownPriority
                ? `${PRIORITY_LABEL[shownPriority]} — cliquer pour changer`
                : "Définir une priorité"
            }
            aria-label={
              shownPriority ? PRIORITY_LABEL[shownPriority] : "Définir une priorité"
            }
            onClick={clickPriority}
            className={cn(
              "flex size-6 shrink-0 items-center justify-center rounded-full text-xs transition-opacity hover:bg-muted",
              // While a click is pending the value has not landed yet: a
              // faint ring says the dot is still armed for another click.
              pendingPriority && "ring-1 ring-primary/40",
              // A finished task's priority is history: fade it right down so
              // the row stops competing with the open ones.
              done && "opacity-25 hover:opacity-100",
            )}
          >
            {shownPriority ? (
              PRIORITY_EMOJI[shownPriority]
            ) : (
              <Circle className="size-3 text-muted-foreground/25" />
            )}
          </button>
        )}
        {/* The column stays even when empty so priorities line up row to row;
            the carry-over count itself goes quiet once the task is done. */}
        <span className="flex w-7 shrink-0 justify-end">
          {carriedOverWeeks > 0 && (
            <Badge
              className={cn(
                "border-none bg-warn-bg text-[11px] font-medium text-warn-fg",
                done && "opacity-25",
              )}
            >
              ×{carriedOverWeeks}
            </Badge>
          )}
        </span>
      </div>
    </div>
  );
}
