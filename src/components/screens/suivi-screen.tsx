"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Chip } from "@/components/chip";
import { CardColumns } from "@/components/card-columns";
import { MemoEntryCard } from "@/components/memo-entry-card";
import { MemoEntryForm } from "@/components/memo-entry-form";
import { memoEntries } from "@/lib/env/selectors";
import { useEnv } from "@/lib/env/store";

export function SuiviScreen() {
  const { doc } = useEnv();
  const params = useSearchParams();
  // undefined = the user has not picked yet, so the ?p= hint (or the global
  // view) decides; null = they explicitly went back to every project.
  const [selection, setSelection] = useState<string | null | undefined>(
    undefined,
  );
  const [showArchived, setShowArchived] = useState(false);
  if (!doc) return null;

  const projects = doc.projects
    .filter((p) => !p.archived)
    .sort(
      (a, b) =>
        a.sortOrder - b.sortOrder ||
        a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
    );
  const fromParam = projects.find((p) => p.id === params.get("p")) ?? null;
  const focused =
    selection !== undefined
      ? (projects.find((p) => p.id === selection) ?? null)
      : fromParam;

  function toggle(id: string) {
    setSelection(focused?.id === id ? null : id);
  }

  const view = memoEntries(doc, focused?.id ?? null);
  const count = view.entries.length;
  const countLabel =
    count === 0 ? "aucune séance" : `${count} séance${count > 1 ? "s" : ""}`;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline gap-2">
          <h1 className="text-lg font-semibold">Suivi</h1>
          <span className="truncate text-sm text-muted-foreground">
            {focused ? focused.name : "tous les projets"} · {countLabel}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {projects.map((p) => (
            <Chip
              key={p.id}
              selected={focused?.id === p.id}
              onClick={() => toggle(p.id)}
              className="px-3 py-1.5 text-xs"
            >
              {p.name}
            </Chip>
          ))}
        </div>
      </div>

      {projects.length === 0 && (
        <p className="text-sm text-muted-foreground">
          Aucun projet — crée une première tâche pour démarrer.
        </p>
      )}

      {/* An entry belongs to a project: either focus a chip first, or type
          the project's name + Tab right here, like in the other forms. The
          key remounts the form (and clears it) when the focus changes. */}
      {projects.length > 0 && (
        <MemoEntryForm
          key={focused?.id ?? "all"}
          projectId={focused?.id ?? null}
          projects={projects}
          onFocusProject={(id) => setSelection(id)}
        />
      )}

      {projects.length > 0 && count === 0 && (
        <p className="rounded-2xl bg-accent-soft px-4 py-3 text-sm text-muted-foreground">
          {focused
            ? `Aucune séance pour ${focused.name}. Ajoute-en une ci-dessus.`
            : "Aucune séance. Choisis un projet (ou tape son nom + Tab) pour en créer une."}
        </p>
      )}

      <CardColumns
        items={view.entries}
        weight={(entry) =>
          1 +
          entry.points.length +
          entry.points.reduce((n, p) => n + p.children.length, 0)
        }
      >
        {(entry) => (
          <MemoEntryCard
            key={entry.id}
            entry={entry}
            showProject={!focused}
          />
        )}
      </CardColumns>

      {view.archivedEntries.length > 0 && (
        <button
          type="button"
          onClick={() => setShowArchived((v) => !v)}
          className="self-start rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          {showArchived
            ? "Masquer les entrées archivées"
            : `${view.archivedEntries.length} entrée${view.archivedEntries.length > 1 ? "s" : ""} archivée${view.archivedEntries.length > 1 ? "s" : ""}`}
        </button>
      )}
      {showArchived && (
        <div className="opacity-70">
          <CardColumns items={view.archivedEntries}>
            {(entry) => (
              <MemoEntryCard
                key={entry.id}
                entry={entry}
                showProject={!focused}
              />
            )}
          </CardColumns>
        </div>
      )}
    </div>
  );
}
