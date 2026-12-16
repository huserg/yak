"use client";

import { Check, Layers, Plus, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Kbd } from "@/components/kbd";
import { nextEnvId } from "@/lib/env/cycle";
import { useEnv } from "@/lib/env/store";
import { cn } from "@/lib/utils";

export const OPEN_ENV_SWITCHER_EVENT = "pos-open-env-switcher";
// Dispatched by the mobile tab bar: the pull-up gesture's progress
// (detail.dy = upward travel in px), then its end.
export const ENV_PULL_EVENT = "pos-env-pull";
export const ENV_PULL_END_EVENT = "pos-env-pull-end";

// Travel past which releasing the pull leaves the sheet open.
const PULL_THRESHOLD = 60;
// Horizontal travel that arms the next/previous environment, one per notch.
const NOTCH = 70;
const SETTLE_MS = 220;

type Mode = "closed" | "dragging" | "open" | "closing";

function reducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Which row the sideways travel points at: one environment per notch,
// clamped at the list ends (wrapping mid-gesture would disorient).
function armedIndexFor(
  count: number,
  activeIdx: number,
  travel: number,
): number {
  return Math.min(count - 1, Math.max(0, activeIdx + Math.round(travel / NOTCH)));
}

// Environment switcher: ctrl/cmd+K opens it, ctrl/cmd+shift+K jumps straight
// to the next environment, and on a phone the sheet is pulled up from the tab
// bar — it tracks the finger, opens past the threshold, falls back otherwise.
// One component renders every state so the pulled preview IS the open sheet.
export function EnvSwitcher() {
  const { envs, active, switchEnv } = useEnv();
  const [mode, setMode] = useState<Mode>("closed");
  // Upward travel of the current pull; kept briefly after opening so the
  // settle transition can play, then handed back to the CSS classes.
  const [dy, setDy] = useState(0);
  // Horizontal travel of the same gesture, and whether the sheet has risen
  // (vertical threshold crossed): from there sideways movement arms a row.
  const [dx, setDx] = useState(0);
  const [risen, setRisen] = useState(false);
  const maxDy = useRef(0);
  const panelRef = useRef<HTMLDivElement>(null);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeId = active?.id ?? null;
  const activeIndex = Math.max(
    0,
    envs.findIndex((env) => env.id === activeId),
  );

  useEffect(() => {
    function clearTimer() {
      if (settleTimer.current) clearTimeout(settleTimer.current);
      settleTimer.current = null;
    }
    function onOpen() {
      clearTimer();
      setDy(0);
      setMode("open");
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        return setMode((m) => (m === "closed" ? m : "closed"));
      }
      if (e.key.toLowerCase() !== "k" || !(e.ctrlKey || e.metaKey)) return;
      if (e.altKey) return;
      e.preventDefault();
      if (!e.shiftKey) return onOpen();
      const next = nextEnvId(envs, activeId);
      if (next) void switchEnv(next);
    }
    function onPull(e: Event) {
      clearTimer();
      const detail = (e as CustomEvent).detail ?? {};
      const pulled = Math.max(0, detail.dy ?? 0);
      maxDy.current = Math.max(maxDy.current, pulled);
      setDy(pulled);
      setDx(detail.dx ?? 0);
      if (maxDy.current > PULL_THRESHOLD) setRisen(true);
      setMode((m) => (m === "open" ? m : "dragging"));
    }
    function onPullEnd(e: Event) {
      const detail = (e as CustomEvent).detail ?? {};
      const hasRisen = maxDy.current > PULL_THRESHOLD;
      maxDy.current = 0;
      setRisen(false);
      setDx(0);
      if (hasRisen) {
        // Sideways travel armed a row: commit it on release, nothing sooner.
        const idx = Math.max(0, envs.findIndex((env) => env.id === activeId));
        const target = envs[armedIndexFor(envs.length, idx, detail.dx ?? 0)];
        if (target && target.id !== activeId) {
          setDy(0);
          setMode("closed");
          void switchEnv(target.id);
          return;
        }
        setMode("open");
        // Let the settle transition finish, then drop the inline transform.
        settleTimer.current = setTimeout(() => setDy(0), SETTLE_MS);
        return;
      }
      if (reducedMotion()) {
        setDy(0);
        return setMode("closed");
      }
      setMode("closing");
      settleTimer.current = setTimeout(() => {
        setDy(0);
        setMode("closed");
      }, SETTLE_MS);
    }
    window.addEventListener(OPEN_ENV_SWITCHER_EVENT, onOpen);
    window.addEventListener(ENV_PULL_EVENT, onPull);
    window.addEventListener(ENV_PULL_END_EVENT, onPullEnd);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(OPEN_ENV_SWITCHER_EVENT, onOpen);
      window.removeEventListener(ENV_PULL_EVENT, onPull);
      window.removeEventListener(ENV_PULL_END_EVENT, onPullEnd);
      window.removeEventListener("keydown", onKey);
    };
    // Re-registered when the list or the active environment changes, so the
    // cycle always walks the current environments.
  }, [envs, activeId, switchEnv]);

  // Land the focus on the active row once open, so the arrows and enter have
  // a starting point (only the keyboard shows the focus ring).
  useEffect(() => {
    if (mode !== "open") return;
    panelRef.current
      ?.querySelector<HTMLButtonElement>('[data-env-row][data-active="true"]')
      ?.focus({ preventScroll: true });
  }, [mode]);

  // Arrows walk the rows instead of scrolling the page behind the sheet; the
  // rows are real buttons, so Enter and Space already activate them.
  function onSheetKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const rows = [
      ...e.currentTarget.querySelectorAll<HTMLButtonElement>("[data-env-row]"),
    ];
    if (rows.length === 0) return;
    const current = rows.indexOf(document.activeElement as HTMLButtonElement);
    const delta = e.key === "ArrowDown" ? 1 : -1;
    const target =
      current === -1 ? 0 : (current + delta + rows.length) % rows.length;
    rows[target].focus();
  }

  function close() {
    if (settleTimer.current) clearTimeout(settleTimer.current);
    settleTimer.current = null;
    maxDy.current = 0;
    setDy(0);
    setDx(0);
    setRisen(false);
    setMode("closed");
  }

  if (mode === "closed" || typeof document === "undefined") return null;

  // Inline transforms only exist on mobile (the gesture starts on the mobile
  // tab bar), so they never fight the md: centering classes.
  const panelStyle =
    mode === "dragging"
      ? risen
        ? {
            transform: "translateY(0px)",
            transition: reducedMotion()
              ? undefined
              : `transform ${SETTLE_MS}ms ease-out`,
          }
        : { transform: `translateY(max(0px, calc(100% - ${dy}px)))` }
      : mode === "closing"
        ? {
            transform: "translateY(105%)",
            transition: `transform ${SETTLE_MS}ms ease-in`,
          }
        : dy > 0
          ? {
              transform: "translateY(0px)",
              transition: reducedMotion()
                ? undefined
                : `transform ${SETTLE_MS}ms ease-out`,
            }
          : undefined;
  const overlayStyle =
    mode === "dragging"
      ? {
          opacity: risen ? 1 : Math.min(1, dy / 240),
          transition: "none" as const,
        }
      : mode === "closing"
        ? { opacity: 0 }
        : undefined;

  const arming = mode === "dragging" && risen && envs.length > 1;
  const armed = arming ? armedIndexFor(envs.length, activeIndex, dx) : null;
  const armedEnv = armed !== null ? envs[armed] : null;
  // The list echoes the finger's sideways travel, so the slide reads under it.
  const echo = arming ? Math.max(-16, Math.min(16, dx * 0.08)) : 0;

  return createPortal(
    <>
      <div
        className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px] transition-opacity"
        style={overlayStyle}
        onClick={close}
        aria-hidden
      />
      <div
        ref={panelRef}
        className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-w-3xl flex-col gap-4 rounded-t-3xl border-t border-border/60 bg-card p-5 pb-[max(28px,env(safe-area-inset-bottom))] shadow-2xl md:inset-x-auto md:top-1/2 md:bottom-auto md:left-1/2 md:w-full md:max-w-md md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-3xl md:border md:p-6"
        style={panelStyle}
        onKeyDown={onSheetKeyDown}
      >
        <div className="h-1 w-9 self-center rounded-full bg-border md:hidden" />
        <div className="flex items-center justify-between">
          <span className="text-base font-semibold">Environnements</span>
          <button
            type="button"
            onClick={close}
            aria-label="Fermer"
            className="flex size-8 items-center justify-center rounded-full bg-muted text-muted-foreground hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="flex flex-col gap-3">
          <div
            className="flex flex-col gap-1"
            style={echo ? { transform: `translateX(${echo}px)` } : undefined}
          >
            {envs.map((env, index) => (
              <button
                key={env.id}
                type="button"
                data-env-row
                data-active={env.id === activeId ? "true" : undefined}
                data-armed={armed === index ? "true" : undefined}
                onClick={() => {
                  close();
                  if (env.id !== activeId) void switchEnv(env.id);
                }}
                className={cn(
                  "flex min-h-11 items-center gap-2.5 rounded-xl px-3 text-left text-sm transition-[transform,opacity] hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                  env.id === activeId && "bg-accent-soft",
                  armed === index && "bg-accent-soft ring-2 ring-primary/60",
                  arming && armed !== index && "opacity-50",
                )}
                style={
                  armed === index
                    ? { transform: "translateX(10px)" }
                    : undefined
                }
              >
                <Layers className="size-4 shrink-0 text-muted-foreground" />
                <span className="flex-1 truncate">{env.label}</span>
                {env.id === activeId && (
                  <Check className="size-4 shrink-0 text-primary" />
                )}
              </button>
            ))}
          </div>
          <Link
            href="/"
            onClick={close}
            className="flex min-h-11 items-center gap-2.5 rounded-xl px-3 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <Plus className="size-4 shrink-0" />
            Ajouter un environnement
          </Link>
          {armedEnv && armedEnv.id !== activeId && (
            <p className="text-xs font-medium text-primary">
              Relâche pour basculer sur « {armedEnv.label} »
            </p>
          )}
          {/* Keyboard hints are desktop matter; on a phone the sheet was just
              pulled open, nothing to explain. */}
          <p
            className={
              envs.length > 1
                ? "hidden flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground md:flex"
                : "flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground"
            }
          >
            {envs.length > 1 ? (
              <>
                <Kbd>↑</Kbd>
                <Kbd>↓</Kbd>
                <span>pour choisir,</span>
                <Kbd>entrée</Kbd>
                <span>pour basculer,</span>
                <Kbd>ctrl</Kbd>
                <Kbd>shift</Kbd>
                <Kbd>K</Kbd>
                <span>pour passer au suivant.</span>
              </>
            ) : (
              <span>
                Un seul environnement — ajoute-en un depuis les réglages.
              </span>
            )}
          </p>
        </div>
      </div>
    </>,
    document.body,
  );
}
