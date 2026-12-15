"use client";

import { TreePalm } from "lucide-react";
import { mutations, useEnv } from "@/lib/env/store";
import { cn } from "@/lib/utils";

// Discreet icon-only toggle: amber when the week is off.
export function WeekOffToggle({
  weekId,
  off,
}: {
  weekId: string;
  off: boolean;
}) {
  const { mutate } = useEnv();
  return (
    <button
      type="button"
      title={off ? "Semaine off — réactiver" : "Marquer la semaine off"}
      aria-label={off ? "Semaine off — réactiver" : "Marquer la semaine off"}
      onClick={() => mutate((doc) => mutations.toggleOffWeek(doc, weekId))}
      className={cn(
        "flex size-8 items-center justify-center rounded-full transition-colors",
        off
          ? "bg-warn-bg text-warn-fg"
          : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      <TreePalm className="size-4" />
    </button>
  );
}
