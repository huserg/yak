"use client";

import {
  BarChart3,
  CalendarDays,
  ClipboardList,
  NotebookPen,
  Send,
  Settings,
  Timer,
} from "lucide-react";
import Link from "next/link";
import { YakLogo } from "@/components/brand/yak-logo";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import {
  ENV_PULL_END_EVENT,
  ENV_PULL_EVENT,
} from "@/components/env-switcher";
import { featureEnabled, unreportedEntries } from "@/lib/env/selectors";
import { useEnv } from "@/lib/env/store";
import { cn } from "@/lib/utils";

// `pullable` marks the bottom tab bar: on touch devices, dragging it upward
// pulls the environment sheet along (see EnvSwitcher). Taps stay taps below
// an 8px travel; past it the gesture owns the pointer and the release click
// is swallowed so no tab navigation fires.
export function NavBar({ pullable = false }: { pullable?: boolean }) {
  const pathname = usePathname();
  const drag = useRef<{
    startX: number;
    startY: number;
    engaged: boolean;
    rejected: boolean;
  } | null>(null);
  const suppressClick = useRef(false);

  function canPull(): boolean {
    return (
      pullable &&
      (window.matchMedia("(pointer: coarse)").matches ||
        "ontouchstart" in window)
    );
  }
  function onPointerDown(e: React.PointerEvent) {
    if (!canPull()) return;
    drag.current = {
      startX: e.clientX,
      startY: e.clientY,
      engaged: false,
      rejected: false,
    };
  }
  function onPointerMove(e: React.PointerEvent) {
    const d = drag.current;
    if (!d || d.rejected) return;
    const dy = d.startY - e.clientY;
    const dx = Math.abs(e.clientX - d.startX);
    if (!d.engaged) {
      if (dx > 8 && dx > dy) {
        d.rejected = true;
        return;
      }
      if (dy <= 8 || dy < dx) return;
      d.engaged = true;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
    window.dispatchEvent(
      new CustomEvent(ENV_PULL_EVENT, {
        detail: { dy: Math.max(0, dy), dx: e.clientX - d.startX },
      }),
    );
  }
  function onPointerUp(e: React.PointerEvent) {
    const d = drag.current;
    drag.current = null;
    if (!d?.engaged) return;
    suppressClick.current = true;
    window.dispatchEvent(
      new CustomEvent(ENV_PULL_END_EVENT, {
        detail: {
          dy: Math.max(0, d.startY - e.clientY),
          dx: e.clientX - d.startX,
        },
      }),
    );
  }
  function onPointerCancel() {
    const d = drag.current;
    drag.current = null;
    if (!d?.engaged) return;
    window.dispatchEvent(
      new CustomEvent(ENV_PULL_END_EVENT, { detail: { dy: 0, dx: 0 } }),
    );
  }
  function onClickCapture(e: React.MouseEvent) {
    if (!suppressClick.current) return;
    suppressClick.current = false;
    e.preventDefault();
    e.stopPropagation();
  }

  const { doc } = useEnv();
  const internal = doc?.settings.timeMode === "internal";
  const unreportedCount = doc && !internal ? unreportedEntries(doc).length : 0;
  const withTime = !doc || featureEnabled(doc, "timeTracking");
  const withWeekly = !doc || featureEnabled(doc, "weekly");
  const withSuivi = !doc || featureEnabled(doc, "suivi");

  const links = [
    { href: "/week", label: "Semaine", icon: CalendarDays },
    ...(withTime
      ? [
          { href: "/time", label: "Temps", icon: Timer },
          internal
            ? { href: "/reports", label: "Rapports", icon: BarChart3 }
            : { href: "/reports", label: "À reporter", icon: Send },
        ]
      : []),
    ...(withWeekly
      ? [{ href: "/weekly", label: "Weekly", icon: ClipboardList }]
      : []),
    ...(withSuivi ? [{ href: "/follow-up", label: "Suivi", icon: NotebookPen }] : []),
    { href: "/settings", label: "Réglages", icon: Settings },
  ];

  return (
    <nav
      className={cn(
        "fixed inset-x-0 bottom-0 z-10 border-t bg-background pb-[env(safe-area-inset-bottom)] md:relative md:h-11 md:border-t-0 md:border-b",
        pullable && "touch-none select-none",
      )}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onClickCapture={onClickCapture}
      onDragStart={(e) => {
        if (pullable) e.preventDefault();
      }}
    >
      {pullable && (
        <div
          aria-hidden
          className="mx-auto mt-1.5 -mb-1 h-1 w-9 rounded-full bg-border"
        />
      )}
      <Link
        href="/"
        aria-label="Accueil Yak : environnements"
        className="absolute top-1/2 left-6 hidden -translate-y-1/2 rounded-md md:flex"
      >
        <YakLogo className="size-7" />
      </Link>
      <ul className="mx-auto flex max-w-3xl justify-around md:h-full md:max-w-6xl md:items-center md:justify-center md:gap-2 md:px-6">
        {links.map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <Link
              href={href}
              draggable={false}
              className={cn(
                "flex flex-col items-center gap-1 px-2 py-2 text-[11px] md:flex-row md:gap-2 md:px-4 md:py-0 md:text-sm",
                pathname === href
                  ? "font-semibold text-primary"
                  : "text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "relative flex",
                  // Keep the badge clear of the label on the horizontal
                  // desktop layout (the mobile layout stacks icon and label).
                  href === "/reports" && unreportedCount > 0 && "md:mr-1.5",
                )}
              >
                <Icon className="size-5 md:size-4" />
                {href === "/reports" && unreportedCount > 0 && (
                  <span className="absolute -top-1.5 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                    {unreportedCount}
                  </span>
                )}
              </span>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
