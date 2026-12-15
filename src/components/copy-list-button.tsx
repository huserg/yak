"use client";

import { Check, Code, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { formatList, type ListItem, type ListStyle } from "@/lib/copy-list";
import { cn } from "@/lib/utils";

const LONG_PRESS_MS = 500;
const FEEDBACK_MS = 1500;

// True while Shift is held anywhere on the page; drives the icon swap so the
// alternate action is visible before the click.
function useShiftHeld(): boolean {
  const [held, setHeld] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => setHeld(e.shiftKey);
    const onBlur = () => setHeld(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
      window.removeEventListener("blur", onBlur);
    };
  }, []);
  return held;
}

// Copies a card as a bulleted list. Click: plain bullets; shift+click or a
// long press (touch): markdown task list. The content is built lazily so the
// card does not format itself on every render.
export function CopyListButton({
  title,
  items,
  className,
}: {
  title: string;
  items: () => ListItem[];
  className?: string;
}) {
  const shift = useShiftHeld();
  const [copied, setCopied] = useState<ListStyle | null>(null);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressed = useRef(false);

  function copy(style: ListStyle) {
    navigator.clipboard?.writeText(formatList(title, items(), style));
    setCopied(style);
    setTimeout(() => setCopied(null), FEEDBACK_MS);
  }
  function clearTimer() {
    if (pressTimer.current) clearTimeout(pressTimer.current);
    pressTimer.current = null;
  }

  const markdown = shift || copied === "markdown";
  const label = copied
    ? "Copié"
    : markdown
      ? "Copier en markdown"
      : "Copier en liste (shift : markdown)";

  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onPointerDown={(e) => {
        if (e.pointerType === "mouse") return;
        longPressed.current = false;
        clearTimer();
        pressTimer.current = setTimeout(() => {
          longPressed.current = true;
          copy("markdown");
        }, LONG_PRESS_MS);
      }}
      onPointerUp={clearTimer}
      onPointerCancel={clearTimer}
      onPointerLeave={clearTimer}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => {
        // The click that ends a long press has already copied.
        if (longPressed.current) {
          longPressed.current = false;
          return;
        }
        copy(e.shiftKey ? "markdown" : "plain");
      }}
      className={cn(
        "flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
        copied && "text-primary",
        className,
      )}
    >
      {copied ? (
        <Check className="size-4" />
      ) : markdown ? (
        <Code className="size-4" />
      ) : (
        <Copy className="size-4" />
      )}
    </button>
  );
}
