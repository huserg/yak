"use client";

import { Play } from "lucide-react";
import { useState } from "react";
import { BottomSheet } from "@/components/bottom-sheet";
import { TimeStructuredForm } from "@/components/time-structured-form";

// Single entry point on the Temps tab: opens the unified time modal
// (manual add with check, or timer start with play).
export function TimeSheetButton({
  date,
  projects,
}: {
  date: string;
  projects: string[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-[15px] font-semibold text-primary-foreground"
      >
        <Play className="size-4 fill-current" />
        Timer · Temps
      </button>
      {open && (
        <BottomSheet title="Temps" onClose={() => setOpen(false)}>
          <TimeStructuredForm
            date={date}
            projects={projects}
            onDone={() => setOpen(false)}
          />
        </BottomSheet>
      )}
    </>
  );
}
