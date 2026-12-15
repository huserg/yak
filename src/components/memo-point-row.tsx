"use client";

import { Check, ListPlus, Send } from "lucide-react";
import { useState } from "react";
import { SwipeRow } from "@/components/swipe-row";
import { Input } from "@/components/ui/input";
import { mutations, useEnv } from "@/lib/env/store";
import type { MemoPointRec } from "@/lib/env/types";
import { cn } from "@/lib/utils";
import { currentWeekId } from "@/lib/week";

// Memo point row: checked points stay visible; swipe right archives or
// restores, swipe left deletes, double-click renames, send promotes to this
// week. Sub-point indentation belongs to the entry card, which draws the
// rail these rows hang from.
export function MemoPointRow({
  point,
  onAddChild,
  handle,
}: {
  point: MemoPointRec;
  onAddChild?: () => void;
  handle?: React.ReactNode;
}) {
  const { mutate, mutateWithResult } = useEnv();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(point.title);

  function submitRename() {
    const value = draft.trim();
    setEditing(false);
    if (!value || value === point.title) return setDraft(point.title);
    mutateWithResult((doc) => mutations.renameMemoPoint(doc, point.id, value));
  }

  return (
    <SwipeRow
      onSwipeLeft={() => mutate((doc) => mutations.deleteMemoPoint(doc, point.id))}
      leftLabel="Supprimer"
      onSwipeRight={() =>
        mutate((doc) =>
          mutations.setMemoPointArchived(doc, point.id, !point.archived),
        )
      }
      rightLabel={point.archived ? "Restaurer" : "Archiver"}
      disabled={editing}
    >
      <div className="group flex min-h-10 items-center gap-2 bg-card py-1">
        {handle}
        <button
          type="button"
          aria-label={point.title}
          onClick={() => mutate((doc) => mutations.toggleMemoPoint(doc, point.id))}
          className={cn(
            "flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border-[1.5px] transition-colors",
            point.checked
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-transparent",
          )}
        >
          {point.checked && <Check className="size-3" strokeWidth={3} />}
        </button>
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
                  setDraft(point.title);
                }
              }}
              className="h-8 w-full"
            />
          </form>
        ) : (
          <span
            onDoubleClick={() => {
              setDraft(point.title);
              setEditing(true);
            }}
            title="Double-clic pour modifier"
            className={cn("flex-1 text-sm", point.checked && "text-muted-foreground")}
          >
            {point.title}
          </span>
        )}
        {onAddChild && (
          <button
            type="button"
            aria-label={`Ajouter un sous-point à ${point.title}`}
            onClick={onAddChild}
            className="flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground/50 transition-colors hover:bg-muted hover:text-foreground focus-visible:text-foreground group-hover:text-muted-foreground"
          >
            <ListPlus className="size-3.5" />
          </button>
        )}
        <button
          type="button"
          title="Envoyer dans la semaine"
          aria-label={`Envoyer ${point.title} dans la semaine`}
          onClick={() =>
            mutateWithResult((doc) =>
              mutations.promoteMemoPoint(doc, point.id, currentWeekId()),
            )
          }
          className="flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <Send className="size-3.5" />
        </button>
      </div>
    </SwipeRow>
  );
}
