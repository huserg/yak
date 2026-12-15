"use client";

import { useRef, useState } from "react";
import { cn } from "@/lib/utils";

// Generic bidirectional swipe row: dragging past the threshold triggers
// the left or right action.
export function SwipeRow({
  onSwipeLeft,
  leftLabel,
  leftClassName = "bg-destructive text-white",
  onSwipeRight,
  rightLabel,
  rightClassName = "bg-warn-bg text-warn-fg",
  disabled,
  threshold = 80,
  children,
}: {
  onSwipeLeft: () => void;
  leftLabel: string;
  leftClassName?: string;
  onSwipeRight?: () => void;
  rightLabel?: string;
  rightClassName?: string;
  disabled?: boolean;
  threshold?: number;
  children: React.ReactNode;
}) {
  const [dx, setDx] = useState(0);
  // The distance also lives in a ref: onPointerUp can fire before the last
  // onPointerMove's state update lands, and a fast swipe must not be lost.
  const dxRef = useRef(0);
  const drag = useRef<{ startX: number } | null>(null);

  // Rows can nest (e.g. a point row's SwipeRow inside an entry card's
  // SwipeRow). Once this row decides to own a gesture, it stops the
  // pointer event from bubbling so an ancestor SwipeRow never sees it —
  // otherwise a single swipe would fire both the inner and outer action.
  // A disabled row still owns and swallows its own pointer gesture (it
  // just never starts a drag), so an ancestor never receives a gesture
  // that landed on this row's own surface. Only when the target is an
  // input/textarea/button does the event keep bubbling, so an ancestor
  // can still handle clicks/focus on those controls.
  function onPointerDown(e: React.PointerEvent) {
    if ((e.target as HTMLElement).closest("input, textarea, button")) return;
    e.stopPropagation();
    if (disabled) return;
    drag.current = { startX: e.clientX };
  }
  function onPointerMove(e: React.PointerEvent) {
    if (!drag.current) return;
    e.stopPropagation();
    const max = onSwipeRight ? 140 : 0;
    const d = Math.max(-140, Math.min(max, e.clientX - drag.current.startX));
    if (Math.abs(d) > 8) {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
    dxRef.current = d;
    setDx(d);
  }
  function onPointerUp(e: React.PointerEvent) {
    if (!drag.current) return;
    e.stopPropagation();
    const d = dxRef.current;
    drag.current = null;
    dxRef.current = 0;
    setDx(0);
    if (d < -threshold) onSwipeLeft();
    else if (d > threshold && onSwipeRight) onSwipeRight();
  }

  return (
    <div
      className="relative touch-pan-y overflow-hidden rounded-lg select-none"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      {dx !== 0 && (
        <div
          className={cn(
            "absolute inset-0 flex items-center px-3.5 text-[13px] font-semibold",
            dx < 0 ? cn("justify-end", leftClassName) : cn("justify-start", rightClassName),
          )}
        >
          {dx < 0 ? leftLabel : rightLabel}
        </div>
      )}
      <div
        className="relative bg-card"
        style={{
          transform: `translateX(${dx}px)`,
          transition: dx !== 0 ? "none" : "transform 0.2s",
        }}
      >
        {children}
      </div>
    </div>
  );
}
