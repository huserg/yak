"use client";

import { CalendarClock } from "lucide-react";
import { useRef } from "react";
import { deadlineLabel, deadlineState } from "@/lib/deadline";
import { cn } from "@/lib/utils";
import { todayISO } from "@/lib/week";

// Tones shared with the deadline calendar, where "done" marks finished tasks.
export const DEADLINE_TONE = {
  upcoming: "bg-muted text-muted-foreground",
  today:
    "bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300",
  late: "bg-destructive/15 text-destructive",
  done: "bg-muted/50 text-muted-foreground/60 line-through",
};

// Coloured date chip: neutral before the day, orange on it, red after.
// A finished task's deadline no longer matters, so it stays neutral.
export function DeadlineBadge({
  deadline,
  done,
  className,
}: {
  deadline: string;
  done?: boolean;
  className?: string;
}) {
  const today = todayISO();
  return (
    <span
      className={cn(
        "rounded-md px-1.5 py-0.5 font-mono text-[11px] font-medium",
        DEADLINE_TONE[done ? "upcoming" : deadlineState(deadline, today)],
        className,
      )}
    >
      {deadlineLabel(deadline, today)}
    </span>
  );
}

// Clicking opens the native date picker of a hidden input, whose own clear
// action removes the deadline.
export function DeadlineButton({
  deadline,
  done,
  onChange,
  iconOnly = false,
}: {
  deadline?: string;
  done: boolean;
  onChange: (deadline: string | undefined) => void;
  // Where the date is already shown by the layout (calendar columns).
  iconOnly?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  if (done && !deadline) return null;
  const label = deadline
    ? `Deadline ${deadlineLabel(deadline, todayISO())}, cliquer pour changer`
    : "Définir une deadline";
  return (
    <span className="relative flex shrink-0">
      <button
        type="button"
        title={label}
        aria-label={label}
        onClick={() => input.current?.showPicker()}
        className={cn(
          "flex h-6 min-w-6 items-center justify-center rounded-full hover:bg-muted",
          done && "opacity-25 hover:opacity-100",
        )}
      >
        {deadline && !iconOnly ? (
          <DeadlineBadge deadline={deadline} done={done} />
        ) : (
          <CalendarClock
            className={cn(
              "size-3.5",
              deadline ? "opacity-60" : "text-muted-foreground/25",
            )}
          />
        )}
      </button>
      <input
        ref={input}
        type="date"
        tabIndex={-1}
        aria-hidden
        value={deadline ?? ""}
        onChange={(e) => onChange(e.target.value || undefined)}
        className="pointer-events-none absolute inset-0 opacity-0"
      />
    </span>
  );
}
