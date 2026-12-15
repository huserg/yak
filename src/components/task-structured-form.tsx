"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { mutations, useEnv } from "@/lib/env/store";
import { featureEnabled } from "@/lib/env/selectors";
import type { TaskPriority } from "@/lib/env/types";
import { PRIORITY_EMOJI } from "@/lib/priority";
import {
  LAST_TASK_PROJECT_KEY,
  readLastProject,
  saveLastProject,
} from "@/lib/last-project";
import { Chip } from "@/components/chip";
import { Kbd } from "@/components/kbd";
import { MicButton } from "@/components/mic-button";
import { ProjectChipPicker } from "@/components/project-chip-picker";
import { announceTaskAdded } from "@/components/task-spawn";
import { Input } from "@/components/ui/input";
import { projectSuggestion } from "@/lib/project-suggestion";
import { cn } from "@/lib/utils";

export function TaskStructuredForm({
  weekId,
  projects,
  initialProject,
  autoFocus,
  onDone,
}: {
  weekId: string;
  projects: string[];
  initialProject?: string;
  autoFocus?: boolean;
  onDone?: () => void;
}) {
  const [title, setTitle] = useState("");
  const [recurring, setRecurring] = useState(false);
  const [priority, setPriority] = useState<TaskPriority | undefined>(undefined);
  const [deadline, setDeadline] = useState("");
  const [project, setProject] = useState<string | null>(
    () =>
      initialProject ??
      readLastProject(LAST_TASK_PROJECT_KEY, projects) ??
      projects[0] ??
      null,
  );
  const [extraProjects, setExtraProjects] = useState<string[]>([]);
  const { doc, mutateWithResult } = useEnv();
  const pending = false;
  const canAdd = title.trim().length > 0 && !!project;
  const allProjects = [...projects, ...extraProjects];
  const suggestion = projectSuggestion(title, allProjects);
  // Never lock an empty environment out of its first project.
  const canCreateProject =
    !doc || featureEnabled(doc, "projectCreation") || allProjects.length === 0;

  function createProject(name: string) {
    setExtraProjects([...extraProjects, name]);
    setProject(name);
  }

  function submit() {
    if (!canAdd || pending) return;
    const { taskId } = mutateWithResult((doc) =>
      mutations.addTaskStructured(
        doc,
        weekId,
        project!,
        title,
        Date.now(),
        recurring,
        priority,
        deadline || undefined,
      ),
    );
    if (taskId) announceTaskAdded(taskId);
    saveLastProject(LAST_TASK_PROJECT_KEY, project!);
    setTitle("");
    setRecurring(false);
    setPriority(undefined);
    setDeadline("");
    onDone?.();
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Input
            placeholder="titre de la tâche"
            value={title}
            autoFocus={autoFocus}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") submit();
              // Typing a project name (or an unambiguous prefix) at the
              // start of the title: Tab selects that project and strips its
              // name from the title, so "acme fix drag" + Tab leaves the
              // title "fix drag" on project Acme.
              if (e.key === "Tab" && !e.shiftKey && suggestion) {
                e.preventDefault();
                setProject(suggestion.project);
                setTitle(suggestion.rest);
              }
            }}
            className="h-10 w-full"
          />
          {suggestion && (
            <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Kbd>Tab</Kbd>
              {suggestion.project}
            </span>
          )}
        </div>
        <MicButton
          onText={(text) =>
            setTitle((prev) => (prev ? `${prev} ${text}` : text))
          }
        />
      </div>
      <ProjectChipPicker
        projects={allProjects}
        selected={project}
        onSelect={setProject}
        canCreate={canCreateProject}
        onCreate={createProject}
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            checked={recurring}
            onChange={(e) => setRecurring(e.target.checked)}
            className="size-4 accent-primary"
          />
          Hebdomadaire (revient chaque semaine)
        </label>
        <div
          role="radiogroup"
          aria-label="Priorité"
          className="flex items-center gap-1.5"
        >
          <span className="text-sm text-muted-foreground">Prio</span>
          {(["high", "low"] as const).map((p) => (
            <Chip
              key={p}
              selected={priority === p}
              onClick={() => setPriority(priority === p ? undefined : p)}
              className="px-2.5 py-1 text-xs"
              aria-label={p === "high" ? "Priorité haute" : "Priorité basse"}
            >
              {PRIORITY_EMOJI[p]}
            </Chip>
          ))}
        </div>
        <label className="flex items-center gap-1.5 text-sm text-muted-foreground">
          Deadline
          <Input
            type="date"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            className="h-8 w-auto"
          />
        </label>
      </div>
      <button
        type="button"
        onClick={submit}
        disabled={!canAdd || pending}
        className={cn(
          "flex h-11 w-full items-center justify-center gap-2 rounded-xl text-[15px] font-semibold transition-colors",
          canAdd
            ? "bg-primary text-primary-foreground"
            : "bg-muted text-muted-foreground",
        )}
      >
        <Check className="size-4" />
        {canAdd ? `Ajouter · ${project}` : "Titre + projet"}
      </button>
    </div>
  );
}
