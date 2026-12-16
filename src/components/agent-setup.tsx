"use client";

import { Bot, Check, Copy } from "lucide-react";
import { useState } from "react";

function Command({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center gap-2 rounded-xl bg-muted py-1.5 pr-1.5 pl-3">
      <code className="min-w-0 flex-1 overflow-x-auto font-mono text-[13px] whitespace-nowrap">
        {text}
      </code>
      <button
        type="button"
        aria-label={copied ? "Commande copiée" : "Copier la commande"}
        onClick={() => {
          void navigator.clipboard?.writeText(text);
          setCopied(true);
        }}
        className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-background hover:text-foreground"
      >
        {copied ? (
          <Check className="size-4 text-primary" />
        ) : (
          <Copy className="size-4" />
        )}
      </button>
    </div>
  );
}

// Setup for AI agents. Commands use the current origin so a self-hosted
// instance shows its own address.
export function AgentSetup() {
  const origin = window.location.origin;
  const steps = [
    {
      title: "Télécharge la CLI (un seul fichier, Node 20 ou plus)",
      command: `curl -fsSL ${origin}/yak.mjs -o yak.mjs`,
    },
    {
      title:
        "Connecte-la à ton environnement : ouvre le lien affiché dans ce navigateur",
      command: "node yak.mjs login",
    },
    {
      title: "Ajoute le serveur MCP à ton agent (ici Claude Code)",
      command: 'claude mcp add yak -- node "$PWD/yak.mjs" serve',
    },
  ];
  return (
    <section
      aria-labelledby="agent-setup-title"
      className="mx-auto w-full max-w-5xl px-5 pb-12"
    >
      <div className="grid gap-8 rounded-3xl border-2 border-primary/30 bg-card p-6 md:grid-cols-[minmax(0,20rem)_1fr] md:p-8">
        <div className="flex flex-col gap-3">
          <Bot className="size-8 text-primary" />
          <h2
            id="agent-setup-title"
            className="font-display text-2xl font-bold tracking-tight"
          >
            Branche ton agent IA
          </h2>
          <p className="text-sm text-muted-foreground">
            Claude, Codex ou tout agent compatible MCP lit et met à jour tes
            tâches et ton temps. La CLI chiffre sur ta machine, comme
            l&apos;app : le serveur ne voit toujours rien.
          </p>
          <p className="text-sm text-muted-foreground">
            Plus court : demande à ton agent de suivre{" "}
            <a
              href="/llms.txt"
              className="font-medium text-primary underline-offset-2 hover:underline"
            >
              {origin.replace(/^https?:\/\//, "")}/llms.txt
            </a>
            .
          </p>
        </div>
        <ol className="flex flex-col gap-5">
          {steps.map((step, index) => (
            <li key={step.command} className="flex gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                {index + 1}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <p className="text-sm font-medium">{step.title}</p>
                <Command text={step.command} />
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
