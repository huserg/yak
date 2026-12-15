"use client";

import { Clock, ListPlus } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { BottomSheet } from "@/components/bottom-sheet";
import { TaskStructuredForm } from "@/components/task-structured-form";
import { TimeStructuredForm } from "@/components/time-structured-form";
import { featureEnabled } from "@/lib/env/selectors";
import { useEnv } from "@/lib/env/store";
import { weekLabel } from "@/lib/labels";

// Completing a task dispatches this event to offer a quick time entry.
export const ADD_TIME_EVENT = "pos-add-time";
// Card "+" buttons dispatch this event to add a task to their project.
export const ADD_TASK_EVENT = "pos-add-task";

export function QuickAdd({
  weekId,
  today,
  projects,
}: {
  weekId: string;
  today: string;
  projects: string[];
}) {
  const [sheet, setSheet] = useState<"tache" | "temps" | null>(null);
  const [presetProject, setPresetProject] = useState<string | undefined>();
  const [presetLabel, setPresetLabel] = useState<string | undefined>();
  const { doc } = useEnv();
  const withTime = !doc || featureEnabled(doc, "timeTracking");
  const timeOnDone = withTime && (!doc || featureEnabled(doc, "timeOnDone"));
  const timeOnDoneRef = useRef(timeOnDone);
  useLayoutEffect(() => {
    timeOnDoneRef.current = timeOnDone;
  }, [timeOnDone]);

  useEffect(() => {
    function onAddTime(e: Event) {
      if (!timeOnDoneRef.current) return;
      setPresetProject((e as CustomEvent).detail?.project);
      setPresetLabel((e as CustomEvent).detail?.label);
      setSheet("temps");
    }
    function onAddTask(e: Event) {
      setPresetProject((e as CustomEvent).detail?.project);
      setSheet("tache");
    }
    window.addEventListener(ADD_TIME_EVENT, onAddTime);
    window.addEventListener(ADD_TASK_EVENT, onAddTask);
    return () => {
      window.removeEventListener(ADD_TIME_EVENT, onAddTime);
      window.removeEventListener(ADD_TASK_EVENT, onAddTask);
    };
  }, []);

  function close() {
    setSheet(null);
    setPresetProject(undefined);
    setPresetLabel(undefined);
  }

  return (
    <>
      <div className="fixed inset-x-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 mx-auto max-w-sm rounded-full border border-border/60 bg-background/70 p-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.35)] backdrop-blur-md md:bottom-6">
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setSheet("tache")}
            className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-card text-[15px] font-semibold shadow-sm hover:bg-muted"
          >
            <ListPlus className="size-4" />
            Tâche
          </button>
          {withTime && (
            <button
              type="button"
              onClick={() => setSheet("temps")}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-primary text-[15px] font-semibold text-primary-foreground"
            >
              <Clock className="size-4" />
              Temps
            </button>
          )}
        </div>
      </div>
      {sheet === "temps" && (
        <BottomSheet
          title={presetProject ? `Temps · ${presetProject}` : "Temps"}
          onClose={close}
        >
          <TimeStructuredForm
            key={`${presetProject ?? "default"}-${presetLabel ?? ""}`}
            date={today}
            projects={projects}
            initialProject={presetProject}
            initialLabel={presetLabel}
            onDone={close}
          />
        </BottomSheet>
      )}
      {sheet === "tache" && (
        <BottomSheet
          title={
            presetProject
              ? `Tâche · ${presetProject}`
              : `Tâche · ${weekLabel(weekId).week}`
          }
          onClose={close}
        >
          <TaskStructuredForm
            key={presetProject ?? "default"}
            weekId={weekId}
            projects={projects}
            initialProject={presetProject}
            autoFocus
            onDone={close}
          />
        </BottomSheet>
      )}
    </>
  );
}
