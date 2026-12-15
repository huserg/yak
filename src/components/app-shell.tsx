"use client";

import { AppVersion } from "@/components/app-version";
import { EnvGate } from "@/components/env-gate";
import { EnvSwitcher } from "@/components/env-switcher";
import { KeyboardNav } from "@/components/keyboard-nav";
import { NavBar } from "@/components/nav-bar";
import { SearchModal } from "@/components/search-modal";
import { useEnv } from "@/lib/env/store";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { ready, active, doc } = useEnv();

  if (!ready) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <div className="size-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }
  if (!active || !doc) return <EnvGate />;

  return (
    <div className="md:flex md:flex-col">
      <KeyboardNav />
      <SearchModal />
      <EnvSwitcher />
      <div className="hidden md:sticky md:top-0 md:z-30 md:block md:bg-background">
        <NavBar />
      </div>
      {/* The action capsule floats 4.5rem above the bottom (plus the safe
          area) and is 3.5rem tall, so on mobile the page has to end above it:
          9rem plus the inset clears it and the nav bar underneath. On desktop
          the capsule sits 1.5rem from the edge, leaving a free strip below it
          where the version stamp fits. */}
      {/* The page is a flex column at least as tall as the viewport (minus the
          2.75rem top nav on desktop) and the stamp carries mt-auto, so it always
          rests at the bottom whatever the content length, never mid-page. */}
      <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col px-4 pt-4 pb-[calc(9rem+env(safe-area-inset-bottom))] md:max-w-6xl md:min-h-[calc(100dvh-2.75rem)] md:px-6 md:pb-1">
        {children}
        <AppVersion />
      </main>
      <div className="md:hidden">
        <NavBar pullable />
      </div>
    </div>
  );
}
