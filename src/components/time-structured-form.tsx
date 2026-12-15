"use client";

import { Check, ChevronLeft, ChevronRight, Play } from "lucide-react";
import { useRef, useState } from "react";
import { mutations, useEnv } from "@/lib/env/store";
import { featureEnabled } from "@/lib/env/selectors";
import { formatMinutes } from "@/lib/format";
import {
  LAST_TIME_PROJECT_KEY,
  readLastProject,
  saveLastProject,
} from "@/lib/last-project";
import { Chip, handleChipNav } from "@/components/chip";
import { Kbd } from "@/components/kbd";
import { MicButton } from "@/components/mic-button";
import { ProjectChipPicker } from "@/components/project-chip-picker";
import { Input } from "@/components/ui/input";
import { durationSuggestion } from "@/lib/duration-suggestion";
import { dayTitle } from "@/lib/labels";
import { projectSuggestion } from "@/lib/project-suggestion";
import { cn } from "@/lib/utils";
import { addDays } from "@/lib/week";

const DURATIONS = [15, 30, 45, 60, 90, 120];

// Unified time modal, laid out like the task form: label first (with the
// same Tab project suggestion), then project chips, then durations, then
// either a manual add (check) or the timer (play).
export function TimeStructuredForm({
  date,
  projects,
  initialProject,
  initialLabel,
  withTimer = true,
  onDone,
}: {
  date: string;
  projects: string[];
  initialProject?: string;
  // Prefilled label — the task title when the sheet follows a completion.
  initialLabel?: string;
  withTimer?: boolean;
  onDone?: () => void;
}) {
  // The target day starts on the caller's date and is adjustable from the
  // sheet header arrows; the timer is unaffected (it always starts now).
  const [day, setDay] = useState(date);
  const [duration, setDuration] = useState<number | null>(null);
  const [project, setProject] = useState<string | null>(
    () => initialProject ?? readLastProject(LAST_TIME_PROJECT_KEY, projects),
  );
  const [label, setLabel] = useState(initialLabel ?? "");
  const [extraProjects, setExtraProjects] = useState<string[]>([]);
  const { doc, mutate, mutateWithResult } = useEnv();
  const pending = false;
  const durGroupRef = useRef<HTMLDivElement>(null);
  const canAdd = duration !== null && project !== null;
  const allProjects = [...projects, ...extraProjects];
  // A duration at the start of the label wins over a project name; applying
  // it leaves the rest, so "1h25 acme réunion" resolves with two Tabs.
  const durSuggestion = durationSuggestion(label);
  const suggestion = durSuggestion
    ? null
    : projectSuggestion(label, allProjects);
  const canCreateProject =
    !doc || featureEnabled(doc, "projectCreation") || allProjects.length === 0;

  function createProject(name: string) {
    setExtraProjects([...extraProjects, name]);
    setProject(name);
  }

  function submitAdd() {
    if (!canAdd || pending) return;
    mutateWithResult((doc) =>
      mutations.addTimeStructured(doc, day, duration!, project!, label || null),
    );
    saveLastProject(LAST_TIME_PROJECT_KEY, project!);
    onDone?.();
  }

  function submitTimer() {
    if (!project || pending) return;
    mutate((doc) => mutations.startTimer(doc, project, label || null));
    saveLastProject(LAST_TIME_PROJECT_KEY, project);
    onDone?.();
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-center gap-1">
        <button
          type="button"
          aria-label="Jour précédent"
          onClick={() => setDay(addDays(day, -1))}
          className="flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <ChevronLeft className="size-4" />
        </button>
        <span className="min-w-44 text-center text-sm font-medium">
          {dayTitle(day)}
        </span>
        <button
          type="button"
          aria-label="Jour suivant"
          onClick={() => setDay(addDays(day, 1))}
          className="flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Input
            placeholder="libellé"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") submitAdd();
              // Same shortcut as the task title: a duration ("1h25") or a
              // project name at the start of the label + Tab applies it and
              // strips it from the label.
              if (e.key === "Tab" && !e.shiftKey) {
                if (durSuggestion) {
                  e.preventDefault();
                  setDuration(durSuggestion.minutes);
                  setLabel(durSuggestion.rest);
                } else if (suggestion) {
                  e.preventDefault();
                  setProject(suggestion.project);
                  setLabel(suggestion.rest);
                }
              }
            }}
            className="h-10 w-full"
          />
          {(durSuggestion || suggestion) && (
            <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Kbd>Tab</Kbd>
              {durSuggestion
                ? formatMinutes(durSuggestion.minutes)
                : suggestion!.project}
            </span>
          )}
        </div>
        <MicButton
          onText={(text) =>
            setLabel((prev) => (prev ? `${prev} ${text}` : text))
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
      <div
        ref={durGroupRef}
        role="radiogroup"
        aria-label="Durée"
        className="flex flex-wrap gap-1.5"
        onKeyDown={(e) => {
          const idx = handleChipNav(e, durGroupRef.current);
          if (idx >= 0 && idx < DURATIONS.length) setDuration(DURATIONS[idx]);
        }}
      >
        {DURATIONS.map((m, i) => (
          <Chip
            key={m}
            selected={duration === m}
            onClick={() => setDuration(duration === m ? null : m)}
            className="px-3 py-1.5 text-xs"
            tabIndex={
              duration === m || (duration === null && i === 0) ? 0 : -1
            }
          >
            {formatMinutes(m)}
          </Chip>
        ))}
        {duration !== null && !DURATIONS.includes(duration) && (
          <Chip
            selected
            onClick={() => setDuration(null)}
            className="px-3 py-1.5 text-xs"
            aria-label={`Durée libre ${formatMinutes(duration)}`}
            tabIndex={0}
          >
            {formatMinutes(duration)}
          </Chip>
        )}
      </div>
      <div className="flex gap-2">
        {withTimer && (
          <button
            type="button"
            aria-label="Démarrer le timer"
            title="Démarrer le timer"
            onClick={submitTimer}
            disabled={!project || pending}
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-xl transition-colors",
              project
                ? "bg-foreground text-background"
                : "bg-muted text-muted-foreground",
            )}
          >
            <Play className="size-4 fill-current" />
          </button>
        )}
        <button
          type="button"
          onClick={submitAdd}
          disabled={!canAdd || pending}
          className={cn(
            "flex h-11 flex-1 items-center justify-center gap-2 rounded-xl text-[15px] font-semibold transition-colors",
            canAdd
              ? "bg-primary text-primary-foreground"
              : "bg-muted text-muted-foreground",
          )}
        >
          <Check className="size-4" />
          {canAdd
            ? `Ajouter ${formatMinutes(duration!)} · ${project}`
            : "Durée + projet"}
        </button>
      </div>
    </div>
  );
}
