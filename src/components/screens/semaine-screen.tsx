"use client";

import { Check, ChevronRight, Search } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { DeadlineCalendar } from "@/components/deadline-calendar";
import { PriorityList } from "@/components/priority-list";
import { ProjectLink } from "@/components/project-link";
import { QuickAdd } from "@/components/quick-add";
import { SortableWeek, type WeekGroup } from "@/components/sortable-week";
import { TaskItem } from "@/components/task-item";
import { TaskSortButton } from "@/components/task-sort-button";
import { TaskSpawnWatcher } from "@/components/task-spawn";
import { TimerPill } from "@/components/timer";
import { WeekNav } from "@/components/week-nav";
import { WeekOffToggle } from "@/components/week-off-toggle";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  featureEnabled,
  knownProjects,
  minutesByProject,
  offWeeksSet,
  projectById,
  tasksForWeek,
  timeEntriesForWeek,
} from "@/lib/env/selectors";
import { useEnv } from "@/lib/env/store";
import { formatMinutes } from "@/lib/format";
import { dayTitle } from "@/lib/labels";
import { useTaskSort } from "@/lib/local-pref";
import { currentWeekId, effectiveCarryOver, todayISO } from "@/lib/week";
import { cn } from "@/lib/utils";

export function SemaineScreen() {
  const { doc } = useEnv();
  const params = useSearchParams();
  const [sort] = useTaskSort();
  if (!doc) return null;

  const today = todayISO();
  const currentWeek = currentWeekId();
  const weekId = params.get("w") ?? currentWeek;
  const isCurrentWeek = weekId === currentWeek;

  const allTasks = tasksForWeek(doc, weekId);
  const offSet = offWeeksSet(doc);
  const groups: WeekGroup[] = [];
  for (const task of allTasks) {
    let group = groups.find((g) => g.projectId === task.projectId);
    if (!group) {
      group = {
        projectId: task.projectId,
        projectName: task.projectName,
        tasks: [],
      };
      groups.push(group);
    }
    group.tasks.push({
      id: task.id,
      title: task.title,
      done: task.status === "done",
      recurring: task.recurring,
      priority: task.priority,
      deadline: task.deadline,
      carriedOverWeeks: effectiveCarryOver(task.createdWeek, weekId, offSet),
    });
  }
  const completedAtOf = new Map(allTasks.map((t) => [t.id, t.completedAt]));
  for (const group of groups) {
    const open = group.tasks.filter((t) => !t.done);
    const doneTasks = group.tasks
      .filter((t) => t.done)
      .sort((a, b) =>
        (completedAtOf.get(b.id) ?? "").localeCompare(
          completedAtOf.get(a.id) ?? "",
        ),
      );
    group.tasks = [...open, ...doneTasks];
  }
  const activeGroups = groups.filter((g) => g.tasks.some((t) => !t.done));
  const completedGroups = groups.filter((g) => g.tasks.every((t) => t.done));

  const todayEntries = isCurrentWeek
    ? timeEntriesForWeek(doc, weekId).filter((e) => e.date === today)
    : [];
  const todayTotal = todayEntries.reduce((sum, e) => sum + e.minutes, 0);
  const weekSums = minutesByProject(doc, weekId);
  const weekTotal = weekSums.reduce((sum, s) => sum + s.minutes, 0);
  const doneCount = allTasks.filter((t) => t.status === "done").length;
  const timer = doc.runningTimer;
  const projects = knownProjects(doc);
  const withTime = featureEnabled(doc, "timeTracking");
  const withScrum = featureEnabled(doc, "scrum");

  return (
    <div className="flex flex-col gap-4 pb-20 md:pb-16">
      <div className="sticky top-0 z-20 -mx-4 bg-background/95 px-4 pt-1 pb-2 backdrop-blur md:top-11 md:-mx-6 md:px-6">
        <div className="flex items-center gap-1.5 md:mx-auto md:max-w-2xl">
          <WeekOffToggle weekId={weekId} off={offSet.has(weekId)} />
          <div className="min-w-0 flex-1">
            <WeekNav weekId={weekId} basePath="/week" />
          </div>
          <TaskSortButton />
          <button
            type="button"
            aria-label="Rechercher"
            onClick={() =>
              window.dispatchEvent(new CustomEvent("pos-open-search"))
            }
            className="flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <Search className="size-4" />
          </button>
          {timer && withTime ? (
            <TimerPill
              timer={timer}
              projectName={projectById(doc, timer.projectId)?.name ?? "?"}
            />
          ) : null}
        </div>
      </div>

      <div
        className={cn(
          "flex flex-col gap-4",
          // The deadline calendar needs the full width, the side cards go below.
          sort !== "deadline" && "md:grid md:grid-cols-3 md:items-start",
        )}
      >
        <div className="md:col-span-2">
          {activeGroups.length === 0 && (
            <p className="text-sm text-muted-foreground">
              {groups.length === 0 ? "Aucune tâche." : "Tout est fait ✓"}
            </p>
          )}
          {sort === "priority" ? (
            <PriorityList groups={activeGroups} />
          ) : sort === "deadline" ? (
            <DeadlineCalendar groups={activeGroups} />
          ) : (
            <SortableWeek
              groups={activeGroups}
              accent
              dndId="projects-dnd-week"
            />
          )}
        </div>

        <div className="flex flex-col gap-4">
          {isCurrentWeek && withTime && (
            <Card className="gap-1.5 py-3.5">
              <CardHeader className="flex items-baseline justify-between px-4">
                <CardTitle className="text-sm">{dayTitle(today)}</CardTitle>
                <span className="font-mono text-[13px] text-muted-foreground">
                  {formatMinutes(todayTotal)}
                </span>
              </CardHeader>
              <CardContent className="px-4">
                {todayEntries.length === 0 && (
                  <p className="py-2 text-[13px] text-muted-foreground">
                    Aucune saisie.
                  </p>
                )}
                {todayEntries.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex min-h-10 items-center gap-2 text-sm"
                  >
                    <span className="w-12 shrink-0 font-mono">
                      {formatMinutes(entry.minutes)}
                    </span>
                    <ProjectLink
                      projectId={entry.projectId}
                      name={entry.projectName}
                      className="font-medium"
                    />
                    <span className="flex-1 truncate text-muted-foreground">
                      {entry.label}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {withScrum && (
          <Link
            href={`/weekly?w=${weekId}`}
            className="flex items-center gap-2.5 rounded-2xl bg-accent-soft p-3 px-4"
          >
            <div className="flex-1">
              <div className="text-xs font-semibold tracking-wider text-primary uppercase">
                Pour le scrum
              </div>
              <div className="mt-0.5 text-[13px]">
                <span className="font-semibold">
                  {doneCount} {doneCount > 1 ? "finies" : "finie"}
                </span>{" "}
                · <span className="font-mono">{formatMinutes(weekTotal)}</span>{" "}
                · {weekSums.length}{" "}
                {weekSums.length > 1 ? "projets" : "projet"}
              </div>
            </div>
            <ChevronRight className="size-4 text-primary" />
          </Link>
          )}

          {completedGroups.map((group) => (
            <Card key={group.projectId} className="gap-1.5 py-3.5">
              <CardHeader className="flex items-baseline justify-between px-4">
                <CardTitle className="text-sm text-muted-foreground">
                  {group.projectName}
                </CardTitle>
                <Check className="size-3.5 text-primary" />
              </CardHeader>
              <CardContent className="px-4">
                {group.tasks.map((task) => (
                  <TaskItem
                    key={task.id}
                    id={task.id}
                    title={task.title}
                    done
                    deadline={task.deadline}
                    carriedOverWeeks={0}
                    projectName={group.projectName}
                    swipeable={false}
                  />
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <QuickAdd weekId={weekId} today={today} projects={projects} />
      <TaskSpawnWatcher />
    </div>
  );
}
