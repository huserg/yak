"use client";

import { Undo2 } from "lucide-react";
import { mutations, useEnv } from "@/lib/env/store";
import type { ActivityRec } from "@/lib/env/types";
import { cn } from "@/lib/utils";

function ActivityLine({ row }: { row: ActivityRec }) {
  const { mutateWithResult } = useEnv();
  const pending = false;
  const time = new Intl.DateTimeFormat("fr-CH", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Zurich",
  }).format(new Date(`${row.createdAt.replace(" ", "T")}Z`));

  return (
    <div className="flex min-h-10 items-center gap-2">
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "truncate text-sm",
            row.undone && "text-muted-foreground line-through",
          )}
          title={row.summary}
        >
          {row.summary}
        </p>
        <p className="text-[11px] text-muted-foreground">{time}</p>
      </div>
      {!row.undone && (
        <button
          type="button"
          aria-label="Annuler cette action"
          title="Annuler"
          disabled={pending}
          onClick={() =>
            mutateWithResult((doc) => mutations.revertActivity(doc, row.id))
          }
          className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <Undo2 className="size-4" />
        </button>
      )}
    </div>
  );
}

export function ActivityList({ rows }: { rows: ActivityRec[] }) {
  if (rows.length === 0) {
    return <p className="text-sm text-muted-foreground">Aucune action.</p>;
  }
  return (
    <div className="flex flex-col">
      {rows.map((row) => (
        <ActivityLine key={row.id} row={row} />
      ))}
    </div>
  );
}
