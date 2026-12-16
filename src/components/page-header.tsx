"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

// Header for secondary pages (outside the tab bar): back arrow, title, an
// optional subtitle line and trailing actions.
export function PageHeader({
  title,
  subtitle,
  badge,
  children,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  badge?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const router = useRouter();
  function back() {
    if (window.history.length > 1) router.back();
    else router.push("/week");
  }
  return (
    <div className="flex items-start gap-2">
      <button
        type="button"
        aria-label="Retour"
        title="Retour"
        onClick={back}
        className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
      </button>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <h1 className="truncate text-lg font-semibold text-primary">
            {title}
          </h1>
          {badge}
        </div>
        {subtitle && (
          <div className="text-sm text-muted-foreground">{subtitle}</div>
        )}
      </div>
      {children}
    </div>
  );
}
