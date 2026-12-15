"use client";

import {
  DoorOpen,
  Bot,
  Download,
  LogIn,
  LogOut,
  RefreshCw,
  Upload,
} from "lucide-react";
import { useRef } from "react";
import { agentKey } from "@/lib/env/agent-key";
import { mergeDocs } from "@/lib/env/merge";
import { normalizeDoc, type EnvDoc } from "@/lib/env/types";
import { useState } from "react";
import { ActivityList } from "@/components/activity-list";
import { FontSizeControl } from "@/components/font-size-control";
import { HelpButton } from "@/components/help-sheet";
import { Kbd } from "@/components/kbd";
import { ProjectSettings } from "@/components/project-settings";
import { ThemeToggle } from "@/components/theme-toggle";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { allProjects, featureEnabled, listActivity } from "@/lib/env/selectors";
import { mutations, useEnv } from "@/lib/env/store";
import type { FeatureKey } from "@/lib/env/types";
import { cn } from "@/lib/utils";

const FEATURES: { key: FeatureKey; label: string; hint: string }[] = [
  {
    key: "timeTracking",
    label: "Suivi du temps",
    hint: "Onglets Temps et rapports, timer, temps du jour",
  },
  {
    key: "timeOnDone",
    label: "Temps après validation",
    hint: "Propose une saisie de temps quand une tâche est finie",
  },
  {
    key: "projectCreation",
    label: "Création de projets",
    hint: "Bouton nouveau projet dans les formulaires",
  },
  {
    key: "scrum",
    label: "Bloc scrum",
    hint: "Résumé de la semaine dans la colonne de droite",
  },
  {
    key: "weekly",
    label: "Vue weekly",
    hint: "Onglet weekly et résumé du lundi",
  },
  {
    key: "suivi",
    label: "Suivi de projet",
    hint: "Onglet suivi : séances, points et listes par projet",
  },
];

function FeatureSwitch({
  enabled,
  onToggle,
  label,
}: {
  enabled: boolean;
  onToggle: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      aria-label={label}
      onClick={onToggle}
      className={cn(
        "relative h-6 w-10 shrink-0 rounded-full transition-colors",
        enabled ? "bg-primary" : "bg-muted-foreground/30",
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 left-0.5 size-5 rounded-full bg-background shadow transition-transform",
          enabled && "translate-x-4",
        )}
      />
    </button>
  );
}

export function ReglagesScreen({ isDark }: { isDark: boolean }) {
  const {
    doc,
    envs,
    active,
    syncState,
    mutate,
    switchEnv,
    closeEnv,
    logoffEnv,
    renameEnvLabel,
  } = useEnv();
  const [shown, setShown] = useState(5);
  const fileRef = useRef<HTMLInputElement>(null);
  const [backupMsg, setBackupMsg] = useState<string | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [copiedAgentKey, setCopiedAgentKey] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState("");
  if (!doc || !active) return null;

  function submitEnvName() {
    const name = nameDraft.trim();
    setEditingName(false);
    if (!name || !active || name === active.label) return;
    mutate((d) => mutations.setEnvName(d, name));
    void renameEnvLabel(active.id, name);
  }

  function exportJson() {
    if (!doc || !active) return;
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(doc, null, 1)], { type: "application/json" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `yak-${active.label}-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function importJson(file: File) {
    void file.text().then((text) => {
      try {
        const parsed = JSON.parse(text) as EnvDoc;
        if (parsed.schema !== 1) throw new Error("schema");
        mutate((d) => mergeDocs(d, normalizeDoc(parsed)));
        setBackupMsg("Import fusionné ✓");
      } catch {
        setBackupMsg("Fichier invalide");
      }
    });
  }

  const projects = allProjects(doc);
  const activity = listActivity(doc, shown);
  const total = doc.activity.length;
  const internal = doc.settings.timeMode === "internal";

  return (
    <div className="flex flex-col gap-4 md:grid md:grid-cols-2 md:items-start">
      <Card className="gap-2 py-4">
        <CardHeader className="px-4">
          <CardTitle className="text-base">Environnements</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2 px-4">
          {envs.map((env) => (
            <div key={env.id} className="flex min-h-10 items-center gap-2">
              {env.id === active.id && editingName ? (
                <input
                  autoFocus
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  onBlur={submitEnvName}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") submitEnvName();
                    if (e.key === "Escape") setEditingName(false);
                  }}
                  className="h-9 flex-1 rounded-lg border border-primary bg-transparent px-2 text-sm outline-none"
                />
              ) : (
                <button
                  type="button"
                  onDoubleClick={() => {
                    if (env.id !== active.id) return;
                    setNameDraft(env.label);
                    setEditingName(true);
                  }}
                  title={
                    env.id === active.id
                      ? "Double-clic pour renommer"
                      : undefined
                  }
                  className={cn(
                    "flex-1 rounded-lg px-2 py-1.5 text-left text-sm font-medium select-none",
                    env.id === active.id && "text-primary",
                  )}
                >
                  {env.label}
                  {env.id === active.id && " · actif"}
                </button>
              )}
              {env.id === active.id ? (
                <span className="size-8" />
              ) : (
                <button
                  type="button"
                  title={`Basculer vers ${env.label}`}
                  aria-label={`Basculer vers ${env.label}`}
                  onClick={() => void switchEnv(env.id)}
                  className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-primary"
                >
                  <LogIn className="size-4" />
                </button>
              )}
              <button
                type="button"
                title="Copier la clé pour un agent (YAK_KEY)"
                aria-label={`Clé pour un agent : ${env.label}`}
                onClick={() => {
                  void navigator.clipboard
                    .writeText(agentKey(env))
                    .then(() => setCopiedAgentKey(env.label));
                }}
                className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-primary"
              >
                <Bot className="size-4" />
              </button>
              <button
                type="button"
                title="Oublier cet environnement sur cet appareil"
                aria-label={`Oublier ${env.label}`}
                onClick={() => void logoffEnv(env.id)}
                className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-destructive"
              >
                <LogOut className="size-4" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => void closeEnv()}
            className="flex h-10 items-center justify-center gap-2 rounded-xl border border-border text-sm font-medium hover:bg-muted"
          >
            <DoorOpen className="size-4" />
            Ajouter / changer d&apos;environnement
          </button>
          {copiedAgentKey && (
            <p className="text-xs text-primary">
              Clé pour un agent de « {copiedAgentKey} » copiée. Elle donne un accès
              complet à cet environnement : garde-la secrète.
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            « Oublier » efface la clé et les données locales de cet appareil.
            Sync : {syncState === "idle" ? "à jour" : syncState}.
          </p>
          <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground">
            <Kbd>ctrl</Kbd>
            <Kbd>K</Kbd>
            <span>liste les environnements,</span>
            <Kbd>ctrl</Kbd>
            <Kbd>shift</Kbd>
            <Kbd>K</Kbd>
            <span>
              passe au suivant ; sur mobile, tire la barre d&apos;onglets vers
              le haut.
            </span>
          </p>
        </CardContent>
      </Card>

      <Card className="gap-2 py-4">
        <CardHeader className="flex flex-row items-center justify-between px-4">
          <CardTitle className="text-base">Affichage & suivi</CardTitle>
          <HelpButton />
        </CardHeader>
        <CardContent className="flex flex-col gap-3 px-4">
          <div className="flex items-center justify-between">
            <span className="text-sm">Mode sombre</span>
            <ThemeToggle isDark={isDark} />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm">Taille du texte</span>
            <FontSizeControl />
          </div>
          {featureEnabled(doc, "timeTracking") && (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm">Mode de suivi du temps</span>
                <button
                  type="button"
                  onClick={() =>
                    mutate((d) =>
                      mutations.setTimeMode(
                        d,
                        internal ? "external" : "internal",
                      ),
                    )
                  }
                  className="flex h-9 items-center gap-2 rounded-full border border-border px-3 text-xs font-medium hover:bg-muted"
                >
                  <RefreshCw className="size-3.5" />
                  {internal ? "Interne (Rapports)" : "Externe (À reporter)"}
                </button>
              </div>
              <p className="text-xs text-muted-foreground">
                Externe : tu reportes tes temps dans un autre outil, avec suivi
                de ce qui reste à reporter. Interne : l&apos;app est ton time
                tracker, avec rapports par projet.
              </p>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm">Objectif hebdo (heures)</span>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  placeholder="ex : 40"
                  defaultValue={
                    doc.settings.weeklyGoalMinutes
                      ? doc.settings.weeklyGoalMinutes / 60
                      : ""
                  }
                  onBlur={(e) => {
                    const hours = parseFloat(e.target.value);
                    mutate((d) =>
                      mutations.setWeeklyGoal(
                        d,
                        Number.isFinite(hours) && hours > 0
                          ? Math.round(hours * 60)
                          : null,
                      ),
                    );
                  }}
                  className="h-9 w-20 rounded-lg border border-border bg-transparent px-2 text-right text-sm outline-none focus:border-primary"
                />
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card className="gap-2 py-4">
        <CardHeader className="px-4">
          <CardTitle className="text-base">Fonctionnalités</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 px-4">
          {FEATURES.map(({ key, label, hint }) => {
            const enabled = featureEnabled(doc, key);
            const dimmed =
              key === "timeOnDone" && !featureEnabled(doc, "timeTracking");
            return (
              <div
                key={key}
                className={cn(
                  "flex items-center justify-between gap-3",
                  dimmed && "opacity-50",
                )}
              >
                <div className="min-w-0">
                  <div className="text-sm">{label}</div>
                  <div className="text-xs text-muted-foreground">{hint}</div>
                </div>
                <FeatureSwitch
                  enabled={enabled}
                  label={label}
                  onToggle={() =>
                    mutate((d) => mutations.setFeature(d, key, !enabled))
                  }
                />
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card className="gap-2 py-4">
        <CardHeader className="px-4">
          <CardTitle className="text-base">Sauvegarde</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2 px-4">
          <button
            type="button"
            onClick={exportJson}
            className="flex h-10 items-center justify-center gap-2 rounded-xl border border-border text-sm font-medium hover:bg-muted"
          >
            <Download className="size-4" />
            Exporter en JSON (local)
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex h-10 items-center justify-center gap-2 rounded-xl border border-border text-sm font-medium hover:bg-muted"
          >
            <Upload className="size-4" />
            Importer un JSON
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) importJson(file);
              e.target.value = "";
            }}
          />
          {backupMsg && (
            <p className="text-xs text-muted-foreground">{backupMsg}</p>
          )}
          <p className="text-xs text-muted-foreground">
            Le fichier est en clair et ne quitte jamais ton appareil — c&apos;est
            ton filet si tu perds ta clé. Range-le en lieu sûr.
          </p>
        </CardContent>
      </Card>

      <Card className="gap-2 py-4">
        <CardHeader className="px-4">
          <CardTitle className="text-base">Projets</CardTitle>
        </CardHeader>
        <CardContent className="px-4">
          <ProjectSettings projects={projects} />
          <p className="mt-2 text-xs text-muted-foreground">
            Double-clic pour renommer · glisser à gauche pour archiver. Un
            projet archivé disparaît des listes et revient dès qu&apos;il est
            réutilisé.
          </p>
        </CardContent>
      </Card>

      <Card className="gap-2 py-4">
        <CardHeader className="px-4">
          <CardTitle className="text-base">Dernières actions</CardTitle>
        </CardHeader>
        <CardContent className="px-4">
          <ActivityList rows={activity} />
          {total > shown && (
            <button
              type="button"
              onClick={() => setShown(shown + 15)}
              className="mt-2 inline-block text-sm font-medium text-primary hover:underline"
            >
              Afficher plus ({total - shown} restantes)
            </button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
