"use client";

import { Pause, Play, Square, X } from "lucide-react";
import { useEffect, useState } from "react";
import Link from "next/link";
import { mutations, useEnv } from "@/lib/env/store";
import { timerElapsedMs } from "@/lib/env/mutations";
import type { RunningTimerRec } from "@/lib/env/types";
import { todayISO } from "@/lib/week";
import { formatMinutes } from "@/lib/format";
import { roundTimerMinutes } from "@/lib/labels";

function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

function fmtClock(sec: number): string {
  const h = String(Math.floor(sec / 3600)).padStart(2, "0");
  const m = String(Math.floor(sec / 60) % 60).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

export function TimerCard({
  timer,
  projectName,
}: {
  timer: RunningTimerRec;
  projectName: string;
}) {
  const now = useNow();
  const { mutate } = useEnv();
  const [editingStart, setEditingStart] = useState(false);
  const paused = !!timer.pausedAt;
  const elapsed = Math.floor(timerElapsedMs(timer, now) / 1000);
  const startDate = new Date(timer.startedAt);
  const startFmt = startDate.toLocaleTimeString("fr-CH", {
    hour: "2-digit",
    minute: "2-digit",
  });

  function submitStart(value: string) {
    setEditingStart(false);
    const [h, m] = value.split(":").map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return;
    const next = new Date(timer.startedAt);
    next.setHours(h, m, 0, 0);
    mutate((doc) => mutations.setTimerStart(doc, next.getTime()));
  }

  return (
    <div className="flex flex-col gap-2.5 rounded-2xl bg-yak-brown p-4 text-yak-beige dark:border dark:border-yak-beige/15">
      <div className="flex items-center justify-between">
        <span className="rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-semibold tracking-widest text-primary-foreground">
          {paused ? "EN PAUSE" : "EN COURS"}
        </span>
        {editingStart ? (
          <input
            type="time"
            defaultValue={startFmt}
            autoFocus
            onBlur={(e) => submitStart(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") submitStart(e.currentTarget.value);
              if (e.key === "Escape") setEditingStart(false);
            }}
            className="rounded-lg border border-yak-beige/25 bg-transparent px-2 py-0.5 text-xs text-yak-beige outline-yak-beige"
          />
        ) : (
          <button
            type="button"
            onClick={() => setEditingStart(true)}
            title="Modifier l'heure de départ"
            className="text-xs text-yak-beige/60 hover:text-yak-beige"
          >
            démarré à {startFmt}
          </button>
        )}
      </div>
      <div className="font-mono text-[44px] leading-none font-semibold">
        {fmtClock(elapsed)}
      </div>
      <div className="text-[13px] text-yak-beige/70">
        <span className="font-semibold text-yak-beige">{projectName}</span>
        {timer.label && <span> · {timer.label}</span>}
      </div>
      <div className="mt-0.5 flex gap-2">
        <button
          type="button"
          onClick={() => mutate((doc) => mutations.stopTimer(doc, todayISO()))}
          className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-yak-beige text-[15px] font-semibold text-yak-brown"
        >
          <Square className="size-3.5 fill-current" />
          Arrêter · {formatMinutes(roundTimerMinutes(elapsed))}
        </button>
        <button
          type="button"
          onClick={() =>
            mutate((doc) =>
              paused ? mutations.resumeTimer(doc) : mutations.pauseTimer(doc),
            )
          }
          aria-label={paused ? "Reprendre" : "Mettre en pause"}
          className="flex size-11 items-center justify-center rounded-xl border border-yak-beige/25 text-yak-beige"
        >
          {paused ? (
            <Play className="size-4 fill-current" />
          ) : (
            <Pause className="size-4" />
          )}
        </button>
        <button
          type="button"
          onClick={() => mutate((doc) => mutations.cancelTimer(doc))}
          aria-label="Annuler le timer"
          className="flex size-11 items-center justify-center rounded-xl border border-yak-beige/25 text-yak-beige/70"
        >
          <X className="size-4" />
        </button>
      </div>
    </div>
  );
}

export function TimerPill({
  timer,
  projectName,
}: {
  timer: RunningTimerRec;
  projectName: string;
}) {
  const now = useNow();
  const elapsed = Math.floor(timerElapsedMs(timer, now) / 1000);
  return (
    <Link
      href="/temps"
      className="inline-flex items-center gap-1.5 rounded-full bg-primary px-2.5 py-1 font-mono text-xs font-semibold text-primary-foreground"
    >
      <span
        className={
          timer.pausedAt
            ? "size-1.5 rounded-full bg-current opacity-50"
            : "size-1.5 animate-pulse rounded-full bg-current"
        }
      />
      {projectName} {fmtClock(elapsed).slice(0, 5)}
    </Link>
  );
}
