"use client";

import { X } from "lucide-react";
import { useEffect } from "react";
import { createPortal } from "react-dom";

// Bottom sheet on mobile, centered dialog on desktop. Escape closes it.
// Rendered in a portal on document.body: screens place their triggers inside
// sticky columns, which are stacking contexts, and a sheet rendered there
// would be painted under transformed content elsewhere on the page.
export function BottomSheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Only ever rendered behind a client-side state change, so document exists;
  // the guard keeps it safe if a screen ever renders it during SSR.
  if (typeof document === "undefined") return null;

  return createPortal(
    <>
      <div
        className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-w-3xl flex-col gap-4 rounded-t-3xl border-t border-border/60 bg-card p-5 pb-[max(28px,env(safe-area-inset-bottom))] shadow-2xl md:inset-x-auto md:top-1/2 md:bottom-auto md:left-1/2 md:w-full md:max-w-md md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-3xl md:border md:p-6"
      >
        <div className="h-1 w-9 self-center rounded-full bg-border md:hidden" />
        <div className="flex items-center justify-between">
          <span className="text-base font-semibold">{title}</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="flex size-8 items-center justify-center rounded-full bg-muted text-muted-foreground hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>
        {children}
      </div>
    </>,
    document.body,
  );
}
