"use client";

import { mutations, useEnv } from "@/lib/env/store";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { formatMinutes } from "@/lib/format";

export function FloatEntryRow({
  id,
  minutes,
  projectName,
  label,
  reported = false,
}: {
  id: string;
  minutes: number;
  projectName: string;
  label: string | null;
  reported?: boolean;
}) {
  const { mutate } = useEnv();
  return (
    <label
      className={cn(
        "flex min-h-11 items-center gap-3 py-1 text-sm",
        reported && "text-muted-foreground",
      )}
    >
      <Checkbox
        checked={reported}
        onCheckedChange={() =>
          mutate((doc) => mutations.setReported(doc, id, !reported))
        }
        aria-label={
          reported
            ? `Remettre ${projectName} à reporter`
            : `Marquer ${projectName} comme reporté`
        }
      />
      <span className="w-14 shrink-0 font-mono">{formatMinutes(minutes)}</span>
      <span className={cn("font-medium", reported && "line-through")}>
        {projectName}
      </span>
      <span className="flex-1 truncate text-muted-foreground">{label}</span>
    </label>
  );
}
