"use client";

import { ArrowDownWideNarrow, CalendarClock, FolderKanban } from "lucide-react";
import { type TaskSort, useTaskSort } from "@/lib/local-pref";
import { cn } from "@/lib/utils";

const SORTS: Record<
  TaskSort,
  { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  project: { label: "par projet", icon: FolderKanban },
  priority: { label: "par priorité", icon: ArrowDownWideNarrow },
  deadline: { label: "par deadline", icon: CalendarClock },
};

// Cycles project → priority → deadline; highlighted when not the default.
export function TaskSortButton() {
  const [sort, cycleSort] = useTaskSort();
  const { label, icon: Icon } = SORTS[sort];
  return (
    <button
      type="button"
      aria-label={`Tri ${label}, cliquer pour changer`}
      title={`Tri ${label}`}
      onClick={cycleSort}
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-full hover:bg-muted",
        sort === "project"
          ? "text-muted-foreground hover:text-foreground"
          : "bg-accent-soft text-primary",
      )}
    >
      <Icon className="size-4" />
    </button>
  );
}
