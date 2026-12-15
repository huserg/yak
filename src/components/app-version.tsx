import { APP_VERSION } from "@/lib/version";

// Discreet release stamp at the foot of the app: readable when looked for,
// quiet otherwise. Also the value the service worker registration uses.
// It sits in the strip below the floating action capsule, so the page's bottom
// padding is kept small on desktop (see AppShell) to leave that strip free.
export function AppVersion() {
  return (
    <p className="mt-auto pt-1.5 text-center font-mono text-[11px] text-muted-foreground/60">
      v{APP_VERSION}
    </p>
  );
}
