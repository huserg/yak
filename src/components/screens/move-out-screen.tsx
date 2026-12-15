"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CANONICAL_ORIGIN } from "@/lib/hosts";
import { getPasskeySecret, passkeySupported, toBase64 } from "@/lib/env/crypto";
import type { MoveMessage } from "@/lib/env/move";
import {
  forgetEnv,
  getActiveEnvId,
  listEnvs,
  saveEnv,
  type EnvEntry,
} from "@/lib/env/registry";
import { uid } from "@/lib/env/types";

type Status = "loading" | "ready" | "waiting" | "blocked" | "timeout" | "done";

const ANSWER_TIMEOUT_MS = 20_000;

// Served on todo.huser.network: hands the remembered environments to yak
// in the browser, then forgets them here.
export function MoveOutScreen() {
  const [envs, setEnvs] = useState<EnvEntry[]>([]);
  const [status, setStatus] = useState<Status>("loading");
  const [hasPasskey, setHasPasskey] = useState(false);
  const [passkeyError, setPasskeyError] = useState<string | null>(null);

  useEffect(() => {
    void listEnvs().then((list) => {
      // The legacy root is rewritten here: nothing to move means straight to yak.
      // Opened as /demenager, the page stays so a passkey can still be unlocked.
      if (list.length === 0 && location.pathname === "/") {
        location.replace(`${CANONICAL_ORIGIN}/`);
        return;
      }
      setEnvs(list);
      setStatus("ready");
    });
    void passkeySupported().then(setHasPasskey);
  }, []);

  // For browsers without WebAuthn related origins: the passkey only answers here.
  async function unlockPasskey() {
    setPasskeyError(null);
    const result = await getPasskeySecret();
    if ("error" in result) {
      setPasskeyError(result.error);
      return;
    }
    const secretB64 = toBase64(result.secret);
    if (envs.some((e) => e.secretB64 === secretB64)) return;
    const entry: EnvEntry = {
      id: uid(),
      label: "Environnement",
      kind: "passkey",
      secretB64,
      credentialId: result.credentialId,
    };
    await saveEnv(entry);
    setEnvs([...envs, entry]);
  }

  async function move() {
    const target = window.open(`${CANONICAL_ORIGIN}/emmenager`);
    if (!target) {
      setStatus("blocked");
      return;
    }
    setStatus("waiting");
    const message: MoveMessage = {
      type: "yak-move",
      envs,
      activeId: await getActiveEnvId(),
    };
    // The yak tab can be closed, or opened without an opener (installed apps).
    const timer = setTimeout(() => {
      window.removeEventListener("message", onMessage);
      setStatus("timeout");
    }, ANSWER_TIMEOUT_MS);
    const onMessage = async (event: MessageEvent) => {
      if (event.origin !== CANONICAL_ORIGIN || event.source !== target) return;
      if (event.data?.type === "yak-ready") target.postMessage(message, CANONICAL_ORIGIN);
      if (event.data?.type === "yak-moved") {
        clearTimeout(timer);
        window.removeEventListener("message", onMessage);
        for (const env of envs) await forgetEnv(env.id);
        setStatus("done");
      }
    };
    window.addEventListener("message", onMessage);
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-5">
      <h1 className="text-2xl font-bold">
        POS Tracker devient <span className="text-primary">Yak</span>
      </h1>
      <Card>
        <CardContent className="flex flex-col gap-4 text-sm">
          {status === "loading" && <p>Chargement…</p>}
          {status === "done" ? (
            <p>
              Déménagé. Continue sur{" "}
              <a href={`${CANONICAL_ORIGIN}/`} className="font-semibold text-primary">
                yak.huser.network
              </a>
              .
            </p>
          ) : (
            status !== "loading" && (
              <>
                <p>
                  L&apos;app a changé d&apos;adresse. Tes environnements mémorisés sur ce
                  navigateur partent avec toi, sans passer par le serveur :
                </p>
                {envs.length === 0 && (
                  <p className="text-muted-foreground">
                    Aucun environnement mémorisé sur ce navigateur.
                  </p>
                )}
                <ul className="list-disc pl-5">
                  {envs.map((env) => (
                    <li key={env.id}>
                      {env.label}
                      <span className="text-muted-foreground">
                        {env.kind === "passkey" ? " · clé d'accès" : " · clé manuelle"}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="text-muted-foreground">
                  Les clés enregistrées dans le gestionnaire de mots de passe restent rangées
                  sous todo.huser.network : toujours consultables, plus proposées sur yak.
                </p>
                {status === "timeout" && (
                  <p className="text-destructive">
                    Yak n&apos;a pas répondu. Laisse l&apos;onglet yak ouvert et réessaie.
                  </p>
                )}
                {status === "blocked" && (
                  <p className="text-destructive">
                    Le navigateur a bloqué la nouvelle fenêtre : autorise-la puis réessaie.
                  </p>
                )}
                {hasPasskey && (
                  <Button variant="outline" onClick={unlockPasskey}>
                    Ajouter un environnement par clé d&apos;accès
                  </Button>
                )}
                {passkeyError && <p className="text-destructive">{passkeyError}</p>}
                <Button onClick={move} disabled={status === "waiting" || envs.length === 0}>
                  {status === "waiting" ? "Déménagement…" : "Déménager vers yak.huser.network"}
                </Button>
              </>
            )
          )}
        </CardContent>
      </Card>
    </main>
  );
}
