"use client";

import { AArrowDown, AArrowUp } from "lucide-react";
import { useTransition } from "react";
import { adjustFontScale } from "@/lib/actions/theme";

export function FontSizeControl() {
  const [pending, startTransition] = useTransition();
  return (
    <div className="flex items-center rounded-full border border-border">
      <button
        type="button"
        aria-label="Réduire le texte"
        disabled={pending}
        onClick={() => startTransition(() => adjustFontScale(-1))}
        className="flex size-8 items-center justify-center rounded-l-full text-muted-foreground hover:bg-muted"
      >
        <AArrowDown className="size-3.5" />
      </button>
      <span className="h-4 w-px bg-border" />
      <button
        type="button"
        aria-label="Agrandir le texte"
        disabled={pending}
        onClick={() => startTransition(() => adjustFontScale(1))}
        className="flex size-8 items-center justify-center rounded-r-full text-muted-foreground hover:bg-muted"
      >
        <AArrowUp className="size-3.5" />
      </button>
    </div>
  );
}
