"use client";

import { useEffect } from "react";
import { APP_VERSION } from "@/lib/version";

export function SwRegister() {
  useEffect(() => {
    // Dev builds change on every edit; a cache-first shell worker would keep
    // serving stale chunks (it re-registers on each load, so purging it once
    // is never enough). Production only.
    if (process.env.NODE_ENV !== "production") return;
    if ("serviceWorker" in navigator) {
      // The release stamp in the URL makes every deploy a new worker script,
      // which installs a fresh cache instead of serving the previous shell.
      void navigator.serviceWorker.register(
        `/sw.js?v=${encodeURIComponent(APP_VERSION)}`,
      );
    }
  }, []);
  return null;
}
