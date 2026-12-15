"use client";

import { Copy } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

export function WeeklyCopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
      className={cn(
        "flex h-10 w-full items-center justify-center gap-2 rounded-xl border text-sm font-medium transition-colors",
        copied
          ? "border-primary bg-accent-soft text-primary"
          : "border-border hover:bg-muted",
      )}
    >
      <Copy className="size-3.5" />
      {copied ? "Copié ✓" : "Copier le résumé"}
    </button>
  );
}
