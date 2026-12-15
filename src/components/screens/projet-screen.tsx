"use client";

import { Clock, ListPlus } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { CardColumns } from "@/components/card-columns";
import { Chip } from "@/components/chip";
import { CopyListButton } from "@/components/copy-list-button";
import { MemoEntryCard } from "@/components/memo-entry-card";
import { MemoEntryForm } from "@/components/memo-entry-form";
import { PageHeader } from "@/components/page-header";
import { ADD_TASK_EVENT, ADD_TIME_EVENT, QuickAdd } from "@/components/quick-add";
import { TaskItem } from "@/components/task-item";
import { TaskSpawnWatcher } from "@/components/task-spawn";
import { TimeEntryRow } from "@/components/time-entry-row";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { WeekGroupedList } from "@/components/week-grouped-list";
import {
  featureEnabled,
  groupByWeek,
  knownProjects,
  memoEntries,
  offWeeksSet,
  projectWorkspace,
  type EntryView,
} from "@/lib/env/selectors";
import { useEnv } from "@/lib/env/store";
import { formatMinutes } from "@/lib/format";
import { dayTitle, weekLabel } from "@/lib/labels";
import { currentWeekId, effectiveCarryOver, todayISO } from "@/lib/week";

type Filter = "all" | "tasks" | "suivi" | "time";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "Tout" },
  { key: "tasks", label: "Tâches" },
  { key: "suivi", label: "Suivi" },
  { key: "time", label: "Temps" },
];

function plural(n: number, word: string): string {
  return `${n} ${word}${n > 1 ? "s" : ""}`;
}

// Entries of one week, split by day in their incoming (date desc) order.
function byDay(entries: EntryView[]): { date: string; entries: EntryView[] }[] {
  const days: { date: string; entries: EntryView[] }[] = [];
  for (const entry of entries) {
    const last = days[days.length - 1];
    if (last && last.date === entry.date) last.entries.push(entry);
    else days.push({ date: entry.date, entries: [entry] });
  }
  return days;
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-sm font-semibold">{children}</h2>;
}

// One project, everything attached to it: open and done tasks, memo entries,
// time entries — each editable with the same rows as the dedicated screens.
export function ProjetScreen() {
  const { doc } = useEnv();
  const params = useSearchParams();
  const [filter, setFilter] = useState<Filter>("all");
  const [showArchived, setShowArchived] = useState(false);
  if (!doc) return null;

  const ws = projectWorkspace(doc, params.get("p") ?? "");
  if (!ws) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="Projet introuvable." />
      </div>
    );
  }

  const { project } = ws;
  const withTime = featureEnabled(doc, "timeTracking");
  const withTimeOnDone = withTime && featureEnabled(doc, "timeOnDone");
  const withSuivi = featureEnabled(doc, "suivi");
  const currentWeek = currentWeekId();
  const offSet = offWeeksSet(doc);
  const memo = withSuivi ? memoEntries(doc, project.id) : null;
  const doneBuckets = groupByWeek(ws.doneTasks, (t) => t.completedAt ?? t.createdAt);
  const timeBuckets = groupByWeek(ws.timeEntries, (e) => e.date);
  const show = (f: Filter) => filter === "all" || filter === f;

  const subtitle = [
    plural(ws.totals.openTasks, "ouverte"),
    withSuivi && plural(ws.totals.memoEntries, "séance"),
    withTime && formatMinutes(ws.totals.minutes),
  ]
    .filter(Boolean)
    .join(" · ");

  const filters = FILTERS.filter(
    (f) => (f.key !== "suivi" || withSuivi) && (f.key !== "time" || withTime),
  );

  function addTask() {
    window.dispatchEvent(
      new CustomEvent(ADD_TASK_EVENT, { detail: { project: project.name } }),
    );
  }
  function addTime() {
    window.dispatchEvent(
      new CustomEvent(ADD_TIME_EVENT, { detail: { project: project.name } }),
    );
  }

  const iconButton =
    "flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground";

  return (
    <div className="flex flex-col gap-4 pb-20 md:pb-16">
      <PageHeader
        title={project.name}
        subtitle={subtitle}
        badge={
          project.archived ? <Badge variant="outline">archivé</Badge> : null
        }
      >
        <button
          type="button"
          aria-label="Ajouter une tâche"
          title="Ajouter une tâche"
          onClick={addTask}
          className={iconButton}
        >
          <ListPlus className="size-4" />
        </button>
        {/* QuickAdd ignores the time event when time-on-done is off. */}
        {withTimeOnDone && (
          <button
            type="button"
            aria-label="Ajouter du temps"
            title="Ajouter du temps"
            onClick={addTime}
            className={iconButton}
          >
            <Clock className="size-4" />
          </button>
        )}
      </PageHeader>

      {filters.length > 2 && (
        <div className="flex flex-wrap gap-1.5">
          {filters.map((f) => (
            <Chip
              key={f.key}
              selected={filter === f.key}
              onClick={() => setFilter(f.key)}
              className="px-3 py-1.5 text-xs"
            >
              {f.label}
            </Chip>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-6 md:grid md:grid-cols-2 md:items-start md:gap-x-8">
        {show("tasks") && (
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <SectionTitle>Tâches ouvertes</SectionTitle>
              {ws.openTasks.length > 0 && (
                <CopyListButton
                  title={project.name}
                  items={() =>
                    ws.openTasks.map((t) => ({ text: t.title, checked: false }))
                  }
                />
              )}
            </div>
            {ws.openTasks.length === 0 && ws.doneTasks.length === 0 && (
              <p className="text-sm text-muted-foreground">
                Aucune tâche pour ce projet.
              </p>
            )}
            {ws.openTasks.length > 0 && (
              <Card className="gap-2 py-4">
                <CardContent className="px-4">
                  {ws.openTasks.map((task) => (
                    <TaskItem
                      key={task.id}
                      id={task.id}
                      title={task.title}
                      done={false}
                      recurring={task.recurring}
                      priority={task.priority}
                      deadline={task.deadline}
                      carriedOverWeeks={effectiveCarryOver(
                        task.createdWeek,
                        currentWeek,
                        offSet,
                      )}
                      projectName={project.name}
                    />
                  ))}
                </CardContent>
              </Card>
            )}
            {ws.openTasks.length === 0 && ws.doneTasks.length > 0 && (
              <p className="text-sm text-muted-foreground">Tout est fait ✓</p>
            )}
            {doneBuckets.length > 0 && (
              <>
                <SectionTitle>Terminées</SectionTitle>
                <WeekGroupedList
                  buckets={doneBuckets}
                  summary={(b) => plural(b.items.length, "finie")}
                  actions={(b) => (
                    <CopyListButton
                      title={`${project.name} · ${weekLabel(b.weekId).week}`}
                      items={() =>
                        b.items.map((t) => ({ text: t.title, checked: true }))
                      }
                      className="-my-1.5 size-6"
                    />
                  )}
                >
                  {(bucket) => (
                    <Card className="gap-1.5 py-3">
                      <CardContent className="px-4">
                        {bucket.items.map((task) => (
                          <TaskItem
                            key={task.id}
                            id={task.id}
                            title={task.title}
                            done
                            recurring={task.recurring}
                            priority={task.priority}
                            deadline={task.deadline}
                            carriedOverWeeks={0}
                            projectName={project.name}
                            swipeable={false}
                          />
                        ))}
                      </CardContent>
                    </Card>
                  )}
                </WeekGroupedList>
              </>
            )}
          </section>
        )}

        <div className="flex flex-col gap-6">
          {memo && show("suivi") && (
            <section className="flex flex-col gap-3">
              <SectionTitle>Suivi</SectionTitle>
              <MemoEntryForm projectId={project.id} projects={[project]} />
              {memo.entries.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  Aucune séance pour {project.name}.
                </p>
              )}
              <CardColumns
                items={memo.entries}
                maxColumns={1}
                weight={(entry) =>
                  1 +
                  entry.points.length +
                  entry.points.reduce((n, p) => n + p.children.length, 0)
                }
              >
                {(entry) => (
                  <MemoEntryCard key={entry.id} entry={entry} showProject={false} />
                )}
              </CardColumns>
              {memo.archivedEntries.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowArchived((v) => !v)}
                  className="self-start rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  {showArchived
                    ? "Masquer les entrées archivées"
                    : `${plural(memo.archivedEntries.length, "entrée")} archivée${memo.archivedEntries.length > 1 ? "s" : ""}`}
                </button>
              )}
              {showArchived && (
                <div className="opacity-70">
                  <CardColumns items={memo.archivedEntries} maxColumns={1}>
                    {(entry) => (
                      <MemoEntryCard
                        key={entry.id}
                        entry={entry}
                        showProject={false}
                      />
                    )}
                  </CardColumns>
                </div>
              )}
            </section>
          )}

          {withTime && show("time") && (
            <section className="flex flex-col gap-3">
              <SectionTitle>Temps</SectionTitle>
              {timeBuckets.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  Aucune saisie de temps.
                </p>
              )}
              <WeekGroupedList
                buckets={timeBuckets}
                summary={(b) =>
                  formatMinutes(b.items.reduce((sum, e) => sum + e.minutes, 0))
                }
                actions={(b) => (
                  <CopyListButton
                    title={`${project.name} · ${weekLabel(b.weekId).week} · ${formatMinutes(
                      b.items.reduce((sum, e) => sum + e.minutes, 0),
                    )}`}
                    items={() =>
                      byDay(b.items).map((day) => ({
                        text: dayTitle(day.date),
                        children: day.entries.map((e) => ({
                          text: [formatMinutes(e.minutes), e.label]
                            .filter(Boolean)
                            .join(" "),
                        })),
                      }))
                    }
                    className="-my-1.5 size-6"
                  />
                )}
              >
                {(bucket) => (
                  <Card className="gap-1.5 py-3">
                    <CardContent className="flex flex-col gap-1 px-4">
                      {byDay(bucket.items).map((day) => (
                        <div key={day.date}>
                          <CardTitle className="text-xs font-medium text-muted-foreground">
                            {dayTitle(day.date)}
                          </CardTitle>
                          {day.entries.map((entry) => (
                            <TimeEntryRow
                              key={entry.id}
                              id={entry.id}
                              rawText={entry.rawText}
                              minutes={entry.minutes}
                              projectId={entry.projectId}
                              projectName={entry.projectName}
                              label={entry.label}
                              showProject={false}
                            />
                          ))}
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}
              </WeekGroupedList>
            </section>
          )}
        </div>
      </div>

      <QuickAdd
        weekId={currentWeek}
        today={todayISO()}
        projects={knownProjects(doc)}
      />
      <TaskSpawnWatcher />
    </div>
  );
}
