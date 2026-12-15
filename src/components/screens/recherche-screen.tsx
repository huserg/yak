"use client";

import { Search } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { CardColumns } from "@/components/card-columns";
import { MemoEntryCard } from "@/components/memo-entry-card";
import { MoreButton } from "@/components/more-button";
import { PageHeader } from "@/components/page-header";
import { TaskItem } from "@/components/task-item";
import { TimeEntryRow } from "@/components/time-entry-row";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { featureEnabled, offWeeksSet, searchGrouped } from "@/lib/env/selectors";
import { useEnv } from "@/lib/env/store";
import { shortDate } from "@/lib/labels";
import { currentWeekId, effectiveCarryOver } from "@/lib/week";

const PAGE = 30;

type Limits = { tasks: number; memos: number; time: number };
const INITIAL_LIMITS: Limits = { tasks: PAGE, memos: PAGE, time: PAGE };

function SectionTitle({
  children,
  count,
}: {
  children: React.ReactNode;
  count: number;
}) {
  return (
    <h2 className="flex items-baseline gap-2 text-sm font-semibold">
      {children}
      <span className="text-xs font-normal text-muted-foreground">{count}</span>
    </h2>
  );
}

// Every match of a query, grouped by type and editable in place. The field
// mirrors the URL so the page can be reloaded or shared as is.
export function RechercheScreen() {
  const { doc } = useEnv();
  const params = useSearchParams();
  const router = useRouter();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [limits, setLimits] = useState<Limits>(INITIAL_LIMITS);
  if (!doc) return null;

  const results = searchGrouped(doc, query);
  const currentWeek = currentWeekId();
  const offSet = offWeeksSet(doc);
  const withSuivi = featureEnabled(doc, "suivi");
  const ready = query.trim().length >= 2;
  const memos = withSuivi ? results.memoEntries : [];
  const empty =
    ready &&
    results.tasks.length === 0 &&
    memos.length === 0 &&
    results.timeEntries.length === 0;

  function update(value: string) {
    setQuery(value);
    setLimits(INITIAL_LIMITS);
    const q = value.trim();
    router.replace(q ? `/recherche?q=${encodeURIComponent(q)}` : "/recherche");
  }
  function more(key: keyof Limits) {
    setLimits((l) => ({ ...l, [key]: l[key] + PAGE }));
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Recherche" />
      <Input
        autoFocus
        value={query}
        onChange={(e) => update(e.target.value)}
        placeholder="tâche, projet, séance, libellé…"
        className="md:max-w-md"
      />

      {!ready && (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <Search className="size-3.5" />
          Tape au moins 2 caractères.
        </p>
      )}
      {empty && <p className="text-sm text-muted-foreground">Aucun résultat.</p>}

      {ready && results.tasks.length > 0 && (
        <section className="flex flex-col gap-3">
          <SectionTitle count={results.tasks.length}>Tâches</SectionTitle>
          <Card className="gap-2 py-4">
            <CardContent className="px-4">
              {results.tasks.slice(0, limits.tasks).map((task) => {
                const open = task.status === "todo";
                return (
                  <TaskItem
                    key={task.id}
                    id={task.id}
                    title={task.title}
                    done={!open}
                    recurring={task.recurring}
                    priority={task.priority}
                    deadline={task.deadline}
                    carriedOverWeeks={
                      open
                        ? effectiveCarryOver(task.createdWeek, currentWeek, offSet)
                        : 0
                    }
                    projectTag={task.projectName}
                    projectId={task.projectId}
                    projectName={task.projectName}
                    swipeable={open}
                  />
                );
              })}
            </CardContent>
          </Card>
          <MoreButton
            label="Plus"
            remaining={results.tasks.length - limits.tasks}
            onClick={() => more("tasks")}
          />
        </section>
      )}

      {ready && memos.length > 0 && (
        <section className="flex flex-col gap-3">
          <SectionTitle count={memos.length}>Suivi</SectionTitle>
          <CardColumns
            items={memos.slice(0, limits.memos)}
            weight={(entry) =>
              1 +
              entry.points.length +
              entry.points.reduce((n, p) => n + p.children.length, 0)
            }
          >
            {(entry) => (
              <MemoEntryCard key={entry.id} entry={entry} showProject />
            )}
          </CardColumns>
          <MoreButton
            label="Plus"
            remaining={memos.length - limits.memos}
            onClick={() => more("memos")}
          />
        </section>
      )}

      {ready && results.timeEntries.length > 0 && (
        <section className="flex flex-col gap-3">
          <SectionTitle count={results.timeEntries.length}>Temps</SectionTitle>
          <Card className="gap-2 py-4">
            <CardContent className="px-4">
              {results.timeEntries.slice(0, limits.time).map((entry) => (
                <div key={entry.id} className="flex items-center gap-2">
                  <span className="w-14 shrink-0 text-xs text-muted-foreground">
                    {shortDate(entry.date)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <TimeEntryRow
                      id={entry.id}
                      rawText={entry.rawText}
                      minutes={entry.minutes}
                      projectId={entry.projectId}
                      projectName={entry.projectName}
                      label={entry.label}
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
          <MoreButton
            label="Plus"
            remaining={results.timeEntries.length - limits.time}
            onClick={() => more("time")}
          />
        </section>
      )}
    </div>
  );
}
