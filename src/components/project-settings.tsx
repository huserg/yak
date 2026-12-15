"use client";

import { Check, Trash2 } from "lucide-react";
import { useState } from "react";
import { mutations, useEnv } from "@/lib/env/store";
import { projectLinkedCounts } from "@/lib/env/selectors";
import { BottomSheet } from "@/components/bottom-sheet";
import { SwipeRow } from "@/components/swipe-row";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type Project = { id: string; name: string; archived: boolean };

// Double-click a name to rename it. Active project: swipe left archives.
// Archived project: swipe right restores, swipe left deletes — with a
// confirmation sheet listing everything the cascade would take when the
// project still has tasks, time entries or memos.
function ProjectRow({ project }: { project: Project }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(project.name);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const { doc, mutate, mutateWithResult } = useEnv();
  const pending = false;

  function deleteNow() {
    setConfirming(false);
    mutate((d) => mutations.deleteProject(d, project.id));
  }

  function requestDelete() {
    if (!doc) return;
    const counts = projectLinkedCounts(doc, project.id);
    const linked =
      counts.tasks + counts.timeEntries + counts.memoEntries + counts.memoPoints;
    if (linked === 0) deleteNow();
    else setConfirming(true);
  }

  function submitRename() {
    if (draft.trim() === project.name) {
      setEditing(false);
      return;
    }
    const result = mutateWithResult((doc) =>
      mutations.renameProject(doc, project.id, draft),
    );
    if (result.error) {
      setError(result.error);
    } else {
      setError(null);
      setEditing(false);
    }
  }

  if (editing) {
    return (
      <div className="flex min-h-11 items-center gap-2">
        <Input
          value={draft}
          disabled={pending}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={submitRename}
          onKeyDown={(e) => {
            if (e.key === "Enter") submitRename();
            if (e.key === "Escape") {
              setEditing(false);
              setDraft(project.name);
            }
          }}
          autoFocus
          className="h-9"
        />
        <button
          type="button"
          aria-label="Valider"
          disabled={pending}
          onClick={submitRename}
          className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground"
        >
          <Check className="size-4" />
        </button>
        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>
    );
  }

  const counts = confirming && doc ? projectLinkedCounts(doc, project.id) : null;

  return (
    <>
      <SwipeRow
        onSwipeLeft={
          project.archived
            ? requestDelete
            : () =>
                mutate((doc) =>
                  mutations.setProjectArchived(doc, project.id, true),
                )
        }
        leftLabel={project.archived ? "Supprimer" : "Archiver"}
        leftClassName={
          project.archived
            ? "bg-destructive text-white"
            : "bg-warn-bg text-warn-fg"
        }
        onSwipeRight={
          project.archived
            ? () =>
                mutate((doc) =>
                  mutations.setProjectArchived(doc, project.id, false),
                )
            : undefined
        }
        rightLabel={project.archived ? "Réactiver" : undefined}
        rightClassName="bg-primary text-primary-foreground"
        disabled={pending}
      >
        <div
          onDoubleClick={() => {
            setDraft(project.name);
            setEditing(true);
          }}
          title="Double-clic pour renommer"
          className="flex min-h-11 items-center"
        >
          <span
            className={cn(
              "flex-1 text-sm font-medium",
              project.archived && "text-muted-foreground line-through",
            )}
          >
            {project.name}
          </span>
        </div>
      </SwipeRow>
      {counts && (
        <BottomSheet
          title={`Supprimer « ${project.name} » ?`}
          onClose={() => setConfirming(false)}
        >
          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">
              Ce projet contient encore :
            </p>
            <ul className="flex flex-col gap-1 text-sm">
              {counts.tasks > 0 && (
                <li>
                  {counts.tasks} tâche{counts.tasks > 1 ? "s" : ""}
                </li>
              )}
              {counts.timeEntries > 0 && (
                <li>
                  {counts.timeEntries} saisie
                  {counts.timeEntries > 1 ? "s" : ""} de temps
                </li>
              )}
              {counts.memoEntries > 0 && (
                <li>
                  {counts.memoEntries} séance
                  {counts.memoEntries > 1 ? "s" : ""} de suivi
                  {counts.memoPoints > 0 &&
                    ` (${counts.memoPoints} point${counts.memoPoints > 1 ? "s" : ""})`}
                </li>
              )}
            </ul>
            <p className="text-sm text-muted-foreground">
              Tout sera supprimé avec le projet, sur tous les appareils, sans
              annulation possible.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="flex h-11 flex-1 items-center justify-center rounded-xl border border-border text-[15px] font-semibold hover:bg-muted"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={deleteNow}
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-destructive text-[15px] font-semibold text-white"
              >
                <Trash2 className="size-4" />
                Supprimer
              </button>
            </div>
          </div>
        </BottomSheet>
      )}
    </>
  );
}

export function ProjectSettings({ projects }: { projects: Project[] }) {
  return (
    <div className="flex flex-col">
      {projects.map((p) => (
        <ProjectRow key={p.id} project={p} />
      ))}
    </div>
  );
}
