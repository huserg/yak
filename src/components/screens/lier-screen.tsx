"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useEnv } from "@/lib/env/store";
import { linkCode, parseLinkParams } from "@/lib/link-params";

// Hands the active environment's secret to the local MCP login listener.
// A form navigation, not fetch: the secret stays out of URLs and history,
// and browsers restrict fetch from a public site to 127.0.0.1.
export function LierScreen() {
  const link = parseLinkParams(useSearchParams());
  const { active } = useEnv();

  return (
    <div className="mx-auto flex max-w-md flex-col gap-4">
      <PageHeader title="Relier un outil local" />
      <Card>
        <CardContent className="flex flex-col gap-4">
          {!link || !active ? (
            <p>Lien invalide, relance la commande login.</p>
          ) : (
            <form
              method="post"
              action={`http://127.0.0.1:${link.port}/callback`}
              className="flex flex-col gap-4"
            >
              <p>
                L&apos;outil en écoute sur ce poste (port {link.port}) recevra
                l&apos;accès complet à « {active.label} ».
              </p>
              <p>
                Ne relie que si ton terminal affiche le code{" "}
                <span className="font-mono font-semibold">{linkCode(link.state)}</span>.
              </p>
              <input type="hidden" name="state" value={link.state} />
              <input type="hidden" name="kind" value={active.kind ?? "manual"} />
              <input type="hidden" name="label" value={active.label} />
              <input
                type="hidden"
                name="secret"
                value={active.keyString ?? active.secretB64 ?? ""}
              />
              <div className="flex justify-end gap-2">
                <Button variant="ghost" nativeButton={false} render={<Link href="/week" />}>
                  Annuler
                </Button>
                <Button type="submit">Relier</Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
