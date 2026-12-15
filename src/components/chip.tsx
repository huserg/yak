"use client";

import { cn } from "@/lib/utils";

export function Chip({
  selected,
  onClick,
  children,
  className,
  disabled,
  tabIndex,
  "aria-label": ariaLabel,
}: {
  selected?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
  tabIndex?: number;
  "aria-label"?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      tabIndex={tabIndex}
      aria-label={ariaLabel}
      data-chip={tabIndex !== undefined ? "" : undefined}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-[13px] transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
        selected
          ? "border-primary bg-primary font-semibold text-primary-foreground"
          : "border-border text-muted-foreground hover:bg-muted",
        className,
      )}
    >
      {children}
    </button>
  );
}

// Spatial arrow-key navigation inside a chip group: left/right follow DOM
// order, up/down jump rows keeping the closest column. Returns the focused
// chip index, or -1 when the event was not an arrow key.
export function handleChipNav(
  e: React.KeyboardEvent,
  container: HTMLElement | null,
): number {
  if (!container) return -1;
  if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
    return -1;
  }
  const chips = Array.from(
    container.querySelectorAll<HTMLButtonElement>("[data-chip]"),
  );
  if (chips.length === 0) return -1;
  e.preventDefault();

  let index = chips.indexOf(document.activeElement as HTMLButtonElement);
  if (index === -1) index = 0;
  let target = index;

  if (e.key === "ArrowLeft") {
    target = Math.max(0, index - 1);
  } else if (e.key === "ArrowRight") {
    target = Math.min(chips.length - 1, index + 1);
  } else {
    const rects = chips.map((c) => c.getBoundingClientRect());
    const tops = [...new Set(rects.map((r) => Math.round(r.top)))].sort(
      (a, b) => a - b,
    );
    const rowIndex = tops.indexOf(Math.round(rects[index].top));
    const nextTop = tops[rowIndex + (e.key === "ArrowDown" ? 1 : -1)];
    if (nextTop !== undefined) {
      const center = rects[index].left + rects[index].width / 2;
      let best = -1;
      let bestDist = Infinity;
      chips.forEach((_, i) => {
        if (Math.round(rects[i].top) !== nextTop) return;
        const dist = Math.abs(rects[i].left + rects[i].width / 2 - center);
        if (dist < bestDist) {
          bestDist = dist;
          best = i;
        }
      });
      if (best >= 0) target = best;
    }
  }
  chips[target].focus();
  return target;
}
