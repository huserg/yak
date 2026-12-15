"use client";

import { useEffect } from "react";

// The task form dispatches this event with the created task's id so the
// screen can reveal where the new row landed.
export const TASK_ADDED_EVENT = "pos-task-added";

export function announceTaskAdded(taskId: string) {
  window.dispatchEvent(
    new CustomEvent(TASK_ADDED_EVENT, { detail: { taskId } }),
  );
}

// Confirmation that an added task actually landed somewhere: once the new
// row exists in the DOM, scroll it into view if needed and play a spawn
// animation on it — otherwise a task added to an off-screen card gives no
// feedback at all. Renders nothing; mount once per screen that lists tasks.
export function TaskSpawnWatcher() {
  useEffect(() => {
    let raf = 0;
    let cleanupTimer: ReturnType<typeof setTimeout> | null = null;

    function reveal(taskId: string) {
      const deadline = performance.now() + 1500;
      cancelAnimationFrame(raf);
      const seek = () => {
        const row = document.querySelector<HTMLElement>(
          `[data-task-id="${taskId}"]`,
        );
        if (!row) {
          if (performance.now() < deadline) raf = requestAnimationFrame(seek);
          return;
        }
        const rect = row.getBoundingClientRect();
        const visible =
          rect.top >= 0 && rect.bottom <= window.innerHeight;
        if (!visible) {
          row.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        row.classList.add("task-spawn");
        if (cleanupTimer) clearTimeout(cleanupTimer);
        cleanupTimer = setTimeout(
          () => row.classList.remove("task-spawn"),
          1700,
        );
      };
      raf = requestAnimationFrame(seek);
    }

    function onAdded(e: Event) {
      const taskId = (e as CustomEvent).detail?.taskId;
      if (typeof taskId === "string") reveal(taskId);
    }
    window.addEventListener(TASK_ADDED_EVENT, onAdded);
    return () => {
      window.removeEventListener(TASK_ADDED_EVENT, onAdded);
      cancelAnimationFrame(raf);
      if (cleanupTimer) clearTimeout(cleanupTimer);
    };
  }, []);
  return null;
}
