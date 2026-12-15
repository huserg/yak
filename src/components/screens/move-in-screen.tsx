"use client";

import Link from "next/link";
import { useEffect } from "react";
import { LEGACY_ORIGIN } from "@/lib/hosts";
import { mergeRegistry, parseMoveMessage } from "@/lib/env/move";
import { listEnvs, saveEnv, setActiveEnvId } from "@/lib/env/registry";

// Served on yak.huser.network: receives the registry posted by the
// move-out page of todo.huser.network.
export function MoveInScreen() {
  useEffect(() => {
    const opener = window.opener as Window | null;
    if (!opener) return;
    const onMessage = async (event: MessageEvent) => {
      if (event.source !== opener) return;
      const move = parseMoveMessage(event.origin, event.data);
      if (!move) return;
      window.removeEventListener("message", onMessage);
      const { added, idMap } = mergeRegistry(await listEnvs(), move.envs);
      for (const entry of added) await saveEnv(entry);
      if (move.activeId && idMap[move.activeId]) await setActiveEnvId(idMap[move.activeId]);
      opener.postMessage({ type: "yak-moved" }, LEGACY_ORIGIN);
      location.replace("/");
    };
    window.addEventListener("message", onMessage);
    opener.postMessage({ type: "yak-ready" }, LEGACY_ORIGIN);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-5 text-sm">
      <p>Réception de tes environnements…</p>
      <p className="text-muted-foreground">
        Rien ne se passe ?{" "}
        <Link href="/" className="font-semibold text-primary">
          Ouvrir Yak
        </Link>
      </p>
    </main>
  );
}
