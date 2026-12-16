"use client";

import { EnvGate } from "@/components/env-gate";
import { LoadingScreen } from "@/components/loading-screen";
import { useEnv } from "@/lib/env/store";

// The home page stays reachable once an environment is open, to add or
// switch environments: entering one leads to its week.
export function Landing() {
  const { ready } = useEnv();
  if (!ready) return <LoadingScreen />;
  return <EnvGate enterTo="/week" />;
}
