// Remembers the last project used per form (tasks vs time logs are separate).
export const LAST_TASK_PROJECT_KEY = "pos-last-task-project";
export const LAST_TIME_PROJECT_KEY = "pos-last-time-project";

export function readLastProject(
  key: string,
  projects: string[],
): string | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = window.localStorage.getItem(key);
    if (!stored) return null;
    return projects.find((p) => p === stored) ?? null;
  } catch {
    return null;
  }
}

export function saveLastProject(key: string, project: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, project);
  } catch {
    // Storage unavailable (private mode) — memory is best-effort.
  }
}
