"use client";

import { useState } from "react";
import { mutations, useEnv } from "@/lib/env/store";
import { ProjectLink } from "@/components/project-link";
import { SwipeRow } from "@/components/swipe-row";
import { Input } from "@/components/ui/input";
import { formatMinutes } from "@/lib/format";

// Double-click to edit the raw line, swipe left to delete. The optional
// handle (drag to another day) is rendered outside the swipe surface.
export function TimeEntryRow({
  id,
  rawText,
  minutes,
  projectId,
  projectName,
  label,
  handle,
  showProject = true,
}: {
  id: string;
  rawText: string;
  minutes: number;
  projectId: string;
  projectName: string;
  label: string | null;
  handle?: React.ReactNode;
  // The project page lists one project only: its name is noise there.
  showProject?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(rawText);
  const [error, setError] = useState<string | null>(null);
  const { mutate, mutateWithResult } = useEnv();
  const pending = false;

  if (editing) {
    return (
      <div className="flex flex-col gap-1 py-1">
        <Input
          value={draft}
          disabled={pending}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setEditing(false);
            if (e.key === "Enter") {
              const result = mutateWithResult((doc) =>
                mutations.updateTimeEntry(doc, id, draft),
              );
              if (result.error) {
                setError(result.error);
              } else {
                setError(null);
                setEditing(false);
              }
            }
          }}
          autoFocus
        />
        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1">
      {handle}
      <div className="min-w-0 flex-1">
        <SwipeRow
          onSwipeLeft={() => mutate((doc) => mutations.deleteTimeEntry(doc, id))}
          leftLabel="Supprimer"
          disabled={pending}
        >
          <div
            onDoubleClick={() => {
              setDraft(rawText);
              setEditing(true);
            }}
            title="Double-clic pour modifier"
            className="flex min-h-11 items-center gap-2 py-1 text-sm"
          >
            <span className="w-13 shrink-0 font-mono">
              {formatMinutes(minutes)}
            </span>
            {showProject && (
              <ProjectLink
                projectId={projectId}
                name={projectName}
                className="font-medium"
              />
            )}
            <span className="flex-1 truncate text-muted-foreground">{label}</span>
          </div>
        </SwipeRow>
      </div>
    </div>
  );
}
