"use client";

import { ArrowUpRight, Check, Clock, NotebookPen, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BottomSheet } from "@/components/bottom-sheet";
import { Input } from "@/components/ui/input";
import { searchDoc } from "@/lib/env/selectors";
import { useEnv } from "@/lib/env/store";
import { formatMinutes } from "@/lib/format";
import { isoWeekId } from "@/lib/week";

export const OPEN_SEARCH_EVENT = "pos-open-search";

// Global search over tasks, memos and time entries. Opens with "/", ctrl+F
// or the loupe.
export function SearchModal() {
  const { doc } = useEnv();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    function onOpen() {
      setQuery("");
      setOpen(true);
    }
    function onKey(e: KeyboardEvent) {
      // ctrl/cmd+F overrides the browser find: the app's search is the one
      // that knows about projects and weeks.
      if (
        e.key.toLowerCase() === "f" &&
        (e.ctrlKey || e.metaKey) &&
        !e.shiftKey &&
        !e.altKey
      ) {
        e.preventDefault();
        onOpen();
        return;
      }
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement;
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable
      ) {
        return;
      }
      e.preventDefault();
      onOpen();
    }
    window.addEventListener(OPEN_SEARCH_EVENT, onOpen);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(OPEN_SEARCH_EVENT, onOpen);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  if (!open || !doc) return null;
  const results = searchDoc(doc, query);

  function go(href: string) {
    setOpen(false);
    router.push(href);
  }

  const canOpenPage = query.trim().length >= 2;
  // Enter or the button: every match, grouped by type, on a full page.
  function openPage() {
    if (!canOpenPage) return;
    go(`/search?q=${encodeURIComponent(query.trim())}`);
  }

  return (
    <BottomSheet title="Recherche" onClose={() => setOpen(false)}>
      <form
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          openPage();
        }}
      >
        <Input
          autoFocus
          placeholder="tâche, projet, séance, libellé…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="flex-1"
        />
        <button
          type="submit"
          disabled={!canOpenPage}
          className="flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-primary px-3 text-sm font-semibold text-primary-foreground disabled:bg-muted disabled:text-muted-foreground"
        >
          <ArrowUpRight className="size-4" />
          Ouvrir
        </button>
      </form>
      <div className="flex max-h-80 flex-col overflow-y-auto">
        {query.trim().length >= 2 && results.length === 0 && (
          <p className="py-2 text-sm text-muted-foreground">Aucun résultat.</p>
        )}
        {results.map((result) =>
          result.kind === "task" ? (
            <button
              key={`t-${result.id}`}
              type="button"
              onClick={() => go(`/week?w=${result.createdWeek}`)}
              className="flex min-h-10 items-center gap-2 rounded-lg px-2 text-left text-sm hover:bg-muted"
            >
              <Check
                className={
                  result.done
                    ? "size-3.5 shrink-0 text-primary"
                    : "size-3.5 shrink-0 text-muted-foreground/40"
                }
              />
              <span className="shrink-0 font-semibold text-primary">
                {result.projectName}
              </span>
              <span className="truncate">{result.title}</span>
            </button>
          ) : result.kind === "memo" ? (
            <button
              key={`m-${result.id}`}
              type="button"
              onClick={() => go(`/follow-up?p=${result.projectId}`)}
              className="flex min-h-10 items-center gap-2 rounded-lg px-2 text-left text-sm hover:bg-muted"
            >
              <NotebookPen className="size-3.5 shrink-0 text-muted-foreground/60" />
              <span className="shrink-0 font-semibold text-primary">
                {result.projectName}
              </span>
              <span className="truncate">{result.title}</span>
            </button>
          ) : (
            <button
              key={`e-${result.id}`}
              type="button"
              onClick={() =>
                go(
                  `/time?w=${isoWeekId(new Date(`${result.date}T12:00:00`))}&d=${result.date}`,
                )
              }
              className="flex min-h-10 items-center gap-2 rounded-lg px-2 text-left text-sm hover:bg-muted"
            >
              <Clock className="size-3.5 shrink-0 text-muted-foreground/60" />
              <span className="w-12 shrink-0 font-mono">
                {formatMinutes(result.minutes)}
              </span>
              <span className="shrink-0 font-semibold text-primary">
                {result.projectName}
              </span>
              <span className="truncate text-muted-foreground">
                {result.rawText} · {result.date}
              </span>
            </button>
          ),
        )}
      </div>
      {query.trim().length < 2 && (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <Search className="size-3.5" />
          Tape au moins 2 caractères — «/» ou ctrl+F ouvre la recherche,
          Entrée la page de résultats
        </p>
      )}
    </BottomSheet>
  );
}
