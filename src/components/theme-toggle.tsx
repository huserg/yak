"use client";

import { Moon, Sun } from "lucide-react";
import { useTransition } from "react";
import { toggleTheme } from "@/lib/actions/theme";

export function ThemeToggle({ isDark }: { isDark: boolean }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      aria-label="Basculer le mode sombre"
      disabled={pending}
      onClick={() => startTransition(() => toggleTheme())}
      className="flex size-8 items-center justify-center rounded-full border border-border text-muted-foreground"
    >
      {isDark ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
    </button>
  );
}
