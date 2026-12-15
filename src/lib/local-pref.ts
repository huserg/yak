// Local display preferences (never synced), same best-effort pattern as
// last-project.ts: localStorage behind try/catch, silent in private mode.
import { useCallback, useSyncExternalStore } from "react";
import type { CalendarFormat } from "@/lib/calendar";

export const TASK_SORT_KEY = "pos-task-sort";
export const CALENDAR_FORMAT_KEY = "pos-calendar-format";

export type TaskSort = "project" | "priority" | "deadline";

const TASK_SORTS: TaskSort[] = ["project", "priority", "deadline"];
const CALENDAR_FORMATS: CalendarFormat[] = ["week", "month", "year"];

function readChoice<T extends string>(key: string, values: T[]): T {
  if (typeof window === "undefined") return values[0];
  try {
    const value = window.localStorage.getItem(key);
    return values.find((v) => v === value) ?? values[0];
  } catch {
    return values[0];
  }
}

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Remembered choice among `values`, the first one being the default.
// useSyncExternalStore renders the default until hydration, then the stored
// value: no mismatch, no setState-in-effect.
function useLocalChoice<T extends string>(
  key: string,
  values: T[],
): [T, (value: T) => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => readChoice(key, values),
    () => values[0],
  );
  const set = useCallback(
    (next: T) => {
      try {
        window.localStorage.setItem(key, next);
      } catch {
        // Storage unavailable: memory is best-effort.
      }
      listeners.forEach((listener) => listener());
    },
    [key],
  );
  return [value, set];
}

// Shared by the week and weekly screens.
export function useTaskSort(): [TaskSort, () => void] {
  const [sort, setSort] = useLocalChoice(TASK_SORT_KEY, TASK_SORTS);
  const cycle = useCallback(
    () =>
      setSort(TASK_SORTS[(TASK_SORTS.indexOf(sort) + 1) % TASK_SORTS.length]),
    [sort, setSort],
  );
  return [sort, cycle];
}

export function useCalendarFormat() {
  return useLocalChoice(CALENDAR_FORMAT_KEY, CALENDAR_FORMATS);
}
