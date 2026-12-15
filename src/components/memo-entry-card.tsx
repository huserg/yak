"use client";

import {
  closestCenter,
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Archive,
  ArchiveRestore,
  CornerDownRight,
  GripVertical,
  Plus,
  X,
} from "lucide-react";
import { useState } from "react";
import { CopyListButton } from "@/components/copy-list-button";
import { MemoPointRow } from "@/components/memo-point-row";
import { ProjectLink } from "@/components/project-link";
import { SwipeRow } from "@/components/swipe-row";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { setDragging } from "@/lib/drag-cursor";
import { mutations, useEnv } from "@/lib/env/store";
import type { MemoEntryView, MemoPointView } from "@/lib/env/selectors";
import type { MemoPointRec } from "@/lib/env/types";
import { shortDate } from "@/lib/labels";
import { cn } from "@/lib/utils";

function PointDragHandle(props: React.HTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      data-drag-handle
      aria-label="Réordonner"
      className="flex size-5 shrink-0 cursor-grab touch-none items-center justify-center text-muted-foreground/40 hover:text-muted-foreground active:cursor-grabbing"
      {...props}
    >
      <GripVertical className="size-3.5" />
    </button>
  );
}

function SortablePointRow({
  point,
  onAddChild,
}: {
  point: MemoPointRec;
  onAddChild?: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: point.id });
  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : undefined,
      }}
    >
      <MemoPointRow
        point={point}
        onAddChild={onAddChild}
        handle={<PointDragHandle {...attributes} {...listeners} />}
      />
    </div>
  );
}

// One séance/checklist: renamable title, points with one sub-level, drag to
// reorder within a sibling list, and a single append field that moves into a
// parent's rail while a sub-point is being added, so where the field sits
// says where the point will land.
export function MemoEntryCard({
  entry,
  showProject,
}: {
  entry: MemoEntryView;
  // The global view mixes projects, so each card has to name its own.
  showProject?: boolean;
}) {
  const { mutate, mutateWithResult } = useEnv();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(entry.title);
  const [newPoint, setNewPoint] = useState("");
  const [childOf, setChildOf] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  // Set once the user has aimed the field at a level in this card; the field
  // then follows the caret on every later level change without stealing focus
  // when the screen first renders.
  const [fieldEngaged, setFieldEngaged] = useState(false);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
  );

  // Resolve the armed parent against the current points: if it was deleted or
  // archived meanwhile, the field falls back to appending a root point.
  const armedParent = entry.points.find((p) => p.id === childOf) ?? null;
  const activePoints = [
    ...entry.points,
    ...entry.points.flatMap((p) => p.children),
  ];
  const checkedCount = activePoints.filter((p) => p.checked).length;

  function arm(parentId: string | null) {
    setFieldEngaged(true);
    setChildOf(parentId);
  }

  function submitRename() {
    const value = draft.trim();
    setEditing(false);
    if (!value || value === entry.title) return setDraft(entry.title);
    mutateWithResult((doc) => mutations.renameMemoEntry(doc, entry.id, value));
  }

  function submitPoint() {
    const value = newPoint.trim();
    if (!value) return;
    mutateWithResult((doc) =>
      mutations.addMemoPoint(doc, entry.id, value, armedParent?.id ?? null),
    );
    setNewPoint("");
  }

  function onDragEnd(event: DragEndEvent) {
    setDragging(false);
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const activeId = String(active.id);
    const overId = String(over.id);
    // Reordering stays inside one sibling list; dropping a point on another
    // level would mean re-parenting, which this screen does not do.
    const lists = [
      entry.points.map((p) => p.id),
      ...entry.points.map((p) => p.children.map((c) => c.id)),
    ];
    const list = lists.find((l) => l.includes(activeId));
    if (!list || !list.includes(overId)) return;
    const next = arrayMove(list, list.indexOf(activeId), list.indexOf(overId));
    mutate((doc) => mutations.reorderMemoPoints(doc, next));
  }

  function appendField(kind: "point" | "child") {
    return (
      <div className="flex min-h-10 items-center gap-2 py-1">
        {/* Mirrors a point row's handle and checkbox widths so the field's
            text starts exactly where point titles do. */}
        <span className="flex size-5 shrink-0 items-center justify-center text-muted-foreground/50">
          {kind === "child" ? (
            <CornerDownRight className="size-3.5" />
          ) : (
            <Plus className="size-4" />
          )}
        </span>
        <span aria-hidden className="size-[18px] shrink-0" />
        <form
          className="min-w-0 flex-1"
          onSubmit={(e) => {
            e.preventDefault();
            submitPoint();
          }}
        >
        <Input
          // Remounts when the field changes level, so autoFocus carries the
          // caret along with it.
          key={childOf ?? "root"}
          autoFocus={fieldEngaged}
          value={newPoint}
          enterKeyHint="go"
          placeholder={kind === "child" ? "nouveau sous-point" : "nouveau point"}
          onChange={(e) => setNewPoint(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") return arm(null);
            if (e.key !== "Tab") return;
            // Tab indents the point being typed under the last root point,
            // shift+Tab brings it back out. Once indented, Tab moves focus
            // as usual so the keyboard is never trapped in the field.
            if (!e.shiftKey && kind === "point") {
              const lastRoot = [...entry.points]
                .reverse()
                .find((p) => p.parentId === null);
              if (lastRoot) {
                e.preventDefault();
                arm(lastRoot.id);
              }
            } else if (e.shiftKey && kind === "child") {
              e.preventDefault();
              arm(null);
            }
          }}
          className="h-8 w-full border-transparent px-0 dark:bg-transparent"
        />
        </form>
        {kind === "child" && (
          <button
            type="button"
            aria-label="Revenir à un point simple"
            title="Revenir à un point simple (shift+tab)"
            onClick={() => arm(null)}
            className="flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>
    );
  }

  function pointBlock(point: MemoPointView) {
    const armedHere = armedParent?.id === point.id;
    return (
      <div key={point.id}>
        <SortablePointRow
          point={point}
          // Orphans surface as roots; nesting under one would create a third
          // level, so only true roots offer a sub-point.
          onAddChild={
            point.parentId === null ? () => arm(point.id) : undefined
          }
        />
        {(point.children.length > 0 || armedHere) && (
          // The rail shows what hangs from this point, and turns to the accent
          // colour while the field is aimed here so the target is unambiguous.
          <div
            className={cn(
              "ml-[26px] border-l pl-2 transition-colors",
              armedHere
                ? "border-l-2 border-primary/70"
                : "border-muted-foreground/25",
            )}
          >
            <SortableContext
              items={point.children.map((c) => c.id)}
              strategy={verticalListSortingStrategy}
            >
              {point.children.map((child) => (
                <SortablePointRow key={child.id} point={child} />
              ))}
            </SortableContext>
            {armedHere && appendField("child")}
          </div>
        )}
      </div>
    );
  }

  return (
    <SwipeRow
      onSwipeLeft={() => mutate((doc) => mutations.deleteMemoEntry(doc, entry.id))}
      leftLabel="Supprimer"
      disabled={editing}
      threshold={130}
    >
      <Card className="gap-1.5 py-4">
        <CardHeader className="flex items-center gap-2 px-4">
          {editing ? (
            <form
              className="min-w-0 flex-1"
              onSubmit={(e) => {
                e.preventDefault();
                submitRename();
              }}
            >
              <Input
                value={draft}
                autoFocus
                enterKeyHint="done"
                onChange={(e) => setDraft(e.target.value)}
                onBlur={submitRename}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    setEditing(false);
                    setDraft(entry.title);
                  }
                }}
                className="h-8 w-full"
              />
            </form>
          ) : (
            <div className="min-w-0 flex-1">
              {showProject && (
                <ProjectLink
                  projectId={entry.projectId}
                  name={entry.projectName}
                  className="block text-[11px] font-semibold text-primary"
                />
              )}
              <CardTitle
                onDoubleClick={() => {
                  setDraft(entry.title);
                  setEditing(true);
                }}
                title="Double-clic pour modifier"
                className="truncate text-base"
              >
                {entry.title}
              </CardTitle>
            </div>
          )}
          <span className="shrink-0 text-xs text-muted-foreground">
            {activePoints.length > 0 && (
              <>
                <span className="font-mono">
                  {checkedCount}/{activePoints.length}
                </span>
                {" · "}
              </>
            )}
            {shortDate(entry.createdAt)}
          </span>
          <CopyListButton
            title={entry.title}
            items={() =>
              entry.points.map((p) => ({
                text: p.title,
                checked: p.checked,
                children: p.children.map((c) => ({
                  text: c.title,
                  checked: c.checked,
                })),
              }))
            }
          />
          <button
            type="button"
            title={entry.archived ? "Désarchiver" : "Archiver la liste"}
            aria-label={entry.archived ? "Désarchiver" : "Archiver la liste"}
            onClick={() =>
              mutate((doc) =>
                mutations.setMemoEntryArchived(doc, entry.id, !entry.archived),
              )
            }
            className="flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            {entry.archived ? (
              <ArchiveRestore className="size-4" />
            ) : (
              <Archive className="size-4" />
            )}
          </button>
        </CardHeader>
        <CardContent className="px-4">
          <DndContext
            id={`memo-dnd-${entry.id}`}
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={() => setDragging(true)}
            onDragCancel={() => setDragging(false)}
            onDragEnd={onDragEnd}
          >
            <SortableContext
              items={entry.points.map((p) => p.id)}
              strategy={verticalListSortingStrategy}
            >
              {entry.points.map((point) => pointBlock(point))}
            </SortableContext>
          </DndContext>
          {!armedParent && appendField("point")}
          {entry.archivedPoints.length > 0 && (
            <div className="mt-1.5">
              <button
                type="button"
                onClick={() => setShowArchived((v) => !v)}
                className="rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                {showArchived
                  ? "Masquer les archivés"
                  : `${entry.archivedPoints.length} archivé${entry.archivedPoints.length > 1 ? "s" : ""}`}
              </button>
            </div>
          )}
          {showArchived &&
            entry.archivedPoints.map((point) => (
              <div key={point.id} className="opacity-60">
                <MemoPointRow point={point} />
              </div>
            ))}
        </CardContent>
      </Card>
    </SwipeRow>
  );
}
