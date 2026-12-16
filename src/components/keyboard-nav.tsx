"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { featureEnabled } from "@/lib/env/selectors";
import { useEnv } from "@/lib/env/store";

// Global shortcuts: 1-N switch between the visible tabs when no field is
// focused. The list mirrors the nav bar, including disabled features.
export function KeyboardNav() {
  const router = useRouter();
  const { doc } = useEnv();
  const withTime = !doc || featureEnabled(doc, "timeTracking");
  const withWeekly = !doc || featureEnabled(doc, "weekly");
  const withSuivi = !doc || featureEnabled(doc, "suivi");
  const routes = [
    "/week",
    ...(withTime ? ["/time", "/reports"] : []),
    ...(withWeekly ? ["/weekly"] : []),
    ...(withSuivi ? ["/follow-up"] : []),
    "/settings",
  ];
  const routesKey = routes.join(",");

  useEffect(() => {
    const list = routesKey.split(",");
    function onKey(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement;
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT" ||
        target.isContentEditable
      ) {
        return;
      }
      const index = Number(e.key) - 1;
      if (index >= 0 && index < list.length && e.key === String(index + 1)) {
        router.push(list[index]);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router, routesKey]);
  return null;
}
