"use client";

// Landing + access screen: shown when no environment is active. Doubles
// as the public page: pitch, features, open source link, legal links.
import { APP_VERSION } from "@/lib/version";
import {
  ArrowRight,
  Bot,
  ClipboardCheck,
  Copy,
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  ListTodo,
  LockKeyhole,
  LogIn,
  Plus,
  Timer,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  formatKey,
  generateKey,
  passkeySupported,
  storeKeyCredential,
} from "@/lib/env/crypto";
import { useEnv } from "@/lib/env/store";
import { Input } from "@/components/ui/input";
import { GithubMark } from "@/components/brand/github-mark";
import { YakLogo } from "@/components/brand/yak-logo";
import { REPO_URL } from "@/lib/hosts";

// A real credential form: password managers offer to save the key when it
// is submitted (plus the Credential Management API where available).
function KeyReveal({
  keyString,
  envName,
  onDone,
}: {
  keyString: string;
  envName: string;
  onDone: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [visible, setVisible] = useState(false);
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        void storeKeyCredential(envName, keyString).finally(onDone);
      }}
    >
      <p className="text-sm font-semibold">Ta clé d&apos;accès est prête.</p>
      <p className="text-[13px] text-muted-foreground">
        En cliquant sur « Entrer », ton gestionnaire de mots de passe
        proposera de l&apos;enregistrer. Tu peux aussi la copier pour la
        ranger manuellement.
      </p>
      <Input
        name="username"
        autoComplete="username"
        readOnly
        value={`pos-tracker · ${envName}`}
        className="text-muted-foreground"
      />
      <div className="flex items-center gap-2">
        <Input
          name="password"
          type={visible ? "text" : "password"}
          autoComplete="new-password"
          readOnly
          value={keyString}
          className="h-10 flex-1 font-mono"
        />
        <button
          type="button"
          aria-label={visible ? "Masquer la clé" : "Afficher la clé"}
          onClick={() => setVisible(!visible)}
          className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border text-muted-foreground hover:bg-muted"
        >
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
        <button
          type="button"
          aria-label="Copier la clé"
          title={copied ? "Copiée ✓" : "Copier la clé"}
          onClick={() => {
            navigator.clipboard?.writeText(keyString);
            setCopied(true);
          }}
          className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border text-muted-foreground hover:bg-muted"
        >
          {copied ? (
            <ClipboardCheck className="size-4 text-primary" />
          ) : (
            <Copy className="size-4" />
          )}
        </button>
      </div>
      <p className="rounded-xl bg-warn-bg px-3 py-2 text-[13px] text-warn-fg">
        Cette clé est l&apos;unique accès à tes données, chiffrées avec elle.
        Perdue = données irrécupérables, personne ne peut la régénérer.
      </p>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={confirmed}
          onChange={(e) => setConfirmed(e.target.checked)}
          className="size-4 accent-primary"
        />
        J&apos;ai mis ma clé en lieu sûr
      </label>
      <button
        type="submit"
        disabled={!confirmed}
        className="flex h-11 items-center justify-center gap-2 rounded-xl bg-primary text-[15px] font-semibold text-primary-foreground disabled:bg-muted disabled:text-muted-foreground"
      >
        <ArrowRight className="size-4" />
        Entrer
      </button>
    </form>
  );
}

// Without enterTo the gate stands in for the page that was asked for, which
// renders in its place once an environment opens.
export function EnvGate({ enterTo }: { enterTo?: string }) {
  const router = useRouter();
  const {
    active,
    envs,
    enterKey,
    createEnvPasskey,
    completePasskey,
    unlockPasskey,
    switchEnv,
  } = useEnv();
  const [mode, setMode] = useState<"home" | "create" | "enter">("home");
  const [label, setLabel] = useState("");
  const [keyInput, setKeyInput] = useState("");
  const [newKey, setNewKey] = useState<string | null>(null);
  const [pendingCredential, setPendingCredential] = useState<string | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [hasPasskey, setHasPasskey] = useState(false);

  useEffect(() => {
    void passkeySupported().then(setHasPasskey);
  }, []);

  function enter(result: { error?: string } = {}) {
    if (result.error) setError(result.error);
    else if (enterTo) router.push(enterTo);
  }

  async function openEnv(id: string) {
    if (id !== active?.id) await switchEnv(id);
    enter();
  }

  // Primary path: a real browser passkey ("clé d'accès") whose PRF output
  // is the encryption secret. Fallback: manual base32 key.
  async function handleCreatePasskey() {
    if (busy) return;
    setBusy(true);
    setError(null);
    const result = await createEnvPasskey(label.trim() || "Perso");
    setBusy(false);
    if (result.error) setError(result.error);
    else if (result.credentialId) setPendingCredential(result.credentialId);
  }

  async function handleCompletePasskey() {
    if (busy || !pendingCredential) return;
    setBusy(true);
    setError(null);
    const result = await completePasskey(
      pendingCredential,
      label.trim() || "Perso",
    );
    setBusy(false);
    enter(result);
  }

  function handleCreateManual() {
    setNewKey(formatKey(generateKey()));
  }

  async function handleUnlockPasskey() {
    if (busy) return;
    setBusy(true);
    setError(null);
    const result = await unlockPasskey();
    setBusy(false);
    enter(result);
  }

  async function handleEnter(key = keyInput) {
    if (busy) return;
    setBusy(true);
    const result = await enterKey(key);
    setBusy(false);
    enter(result);
  }


  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="flex items-center justify-between gap-4 px-5 py-3">
        <span className="flex items-center gap-2 font-display text-base font-bold tracking-tight">
          <YakLogo className="size-7" />
          Yak
        </span>
        <nav className="flex items-center gap-4 text-xs text-muted-foreground">
          <Link href="/privacy" className="hover:text-foreground">
            Confidentialité
          </Link>
          <Link href="/terms" className="hover:text-foreground">
            CGU
          </Link>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 hover:text-foreground"
          >
            <GithubMark className="size-4" />
            <span className="hidden sm:inline">GitHub</span>
          </a>
        </nav>
      </header>

      <main className="mx-auto grid w-full max-w-5xl flex-1 content-center gap-x-14 gap-y-8 px-5 py-8 md:grid-cols-[1fr_minmax(0,24rem)] md:py-12">
        <section className="flex flex-col gap-5">
          <YakLogo className="size-24 md:size-32" />
          <h1 className="font-display text-4xl leading-[1.05] font-extrabold tracking-tight text-balance md:text-6xl">
            Rase tes yaks, garde la&nbsp;trace.
          </h1>
          <p className="max-w-prose text-base text-muted-foreground md:text-lg">
            Note tes tâches projet par projet et le temps qu&apos;elles
            prennent, détours compris. En fin de semaine, ton récap est prêt à
            copier pour le weekly. Tout est chiffré sur ton appareil : le
            serveur ne voit jamais ton contenu.
          </p>
        </section>

        <section className="rounded-3xl border border-border bg-card p-5 shadow-[0_24px_60px_-30px] shadow-yak-brown/40 md:row-span-2 md:self-center md:p-6">
          {newKey ? (
            <KeyReveal
              keyString={newKey}
              envName={label.trim() || "Perso"}
              onDone={() => {
                void enterKey(newKey, label.trim() || "Perso").then(enter);
              }}
            />
          ) : pendingCredential ? (
            <div className="flex flex-col gap-3">
              <p className="text-sm font-semibold">
                Clé d&apos;accès créée ✓
              </p>
              <p className="text-[13px] text-muted-foreground">
                Dernière étape : confirme avec ta biométrie pour activer le
                chiffrement de l&apos;environnement.
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={handleCompletePasskey}
                className="flex h-11 items-center justify-center gap-2 rounded-xl bg-primary text-[15px] font-semibold text-primary-foreground"
              >
                <Fingerprint className="size-4" />
                Activer le chiffrement
              </button>
              {error && <p className="text-sm text-destructive">{error}</p>}
            </div>
          ) : mode === "create" ? (
            <div className="flex flex-col gap-3">
              <p className="text-sm font-semibold">Nouvel environnement</p>
              <Input
                placeholder="nom (ex : Boulot, Perso)"
                value={label}
                autoFocus
                onChange={(e) => setLabel(e.target.value)}
              />
              {hasPasskey && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleCreatePasskey}
                  className="flex h-11 items-center justify-center gap-2 rounded-xl bg-primary text-[15px] font-semibold text-primary-foreground"
                >
                  <Fingerprint className="size-4" />
                  Créer une clé d&apos;accès
                </button>
              )}
              <button
                type="button"
                disabled={busy}
                onClick={handleCreateManual}
                className={
                  hasPasskey
                    ? "flex h-10 items-center justify-center gap-2 rounded-xl border border-border text-sm font-medium hover:bg-muted"
                    : "flex h-11 items-center justify-center gap-2 rounded-xl bg-primary text-[15px] font-semibold text-primary-foreground"
                }
              >
                <KeyRound className="size-4" />
                Clé manuelle
              </button>
              {hasPasskey && (
                <p className="text-xs text-muted-foreground">
                  La clé d&apos;accès est gérée par ton appareil
                  (biométrie) et synchronisée par ton trousseau. La clé
                  manuelle est une chaîne à conserver toi-même.
                </p>
              )}
              {error && <p className="text-sm text-destructive">{error}</p>}
              <button
                type="button"
                onClick={() => setMode("home")}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Retour
              </button>
            </div>
          ) : mode === "enter" ? (
            <form
              className="flex flex-col gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                void handleEnter();
              }}
            >
              <p className="text-sm font-semibold">J&apos;ai déjà une clé</p>
              {hasPasskey && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleUnlockPasskey}
                  className="flex h-11 items-center justify-center gap-2 rounded-xl bg-primary text-[15px] font-semibold text-primary-foreground"
                >
                  <Fingerprint className="size-4" />
                  Utiliser ma clé d&apos;accès
                </button>
              )}
              <p className="text-xs text-muted-foreground">
                Ou saisis une clé manuelle. Le nom de l&apos;environnement
                arrive avec tes données.
              </p>
              <Input
                name="password"
                type="password"
                autoComplete="current-password"
                placeholder="XXXX-XXXX-XXXX-…"
                value={keyInput}
                autoFocus
                onChange={(e) => {
                  setKeyInput(e.target.value);
                  setError(null);
                }}
                className="font-mono"
              />
              {error && <p className="text-sm text-destructive">{error}</p>}
              <button
                type="submit"
                disabled={busy}
                className="flex h-11 items-center justify-center gap-2 rounded-xl bg-primary text-[15px] font-semibold text-primary-foreground"
              >
                <LogIn className="size-4" />
                Ouvrir
              </button>
              <button
                type="button"
                onClick={() => setMode("home")}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Retour
              </button>
            </form>
          ) : (
            <div className="flex flex-col gap-2.5">
              {envs.length > 0 && (
                <>
                  <p className="text-sm font-semibold">Mes environnements</p>
                  {envs.map((env) => (
                    <button
                      key={env.id}
                      type="button"
                      onClick={() => void openEnv(env.id)}
                      className="flex h-11 items-center gap-2 rounded-xl border border-border px-4 text-sm font-medium hover:bg-muted"
                    >
                      <span className="flex-1 truncate text-left">
                        {env.label}
                      </span>
                      {env.id === active?.id && (
                        <span className="text-xs font-normal text-muted-foreground">
                          ouvert
                        </span>
                      )}
                      <ArrowRight className="size-4 text-primary" />
                    </button>
                  ))}
                  <div className="my-1 h-px bg-border" />
                </>
              )}
              <button
                type="button"
                onClick={() => setMode("create")}
                className="flex h-11 items-center justify-center gap-2 rounded-xl bg-primary text-[15px] font-semibold text-primary-foreground"
              >
                <Plus className="size-4" />
                Créer un environnement
              </button>
              <button
                type="button"
                onClick={() => setMode("enter")}
                className="flex h-11 items-center justify-center gap-2 rounded-xl border border-border text-[15px] font-semibold hover:bg-muted"
              >
                <KeyRound className="size-4" />
                J&apos;ai déjà une clé
              </button>
            </div>
          )}
        </section>
        <ul className="flex flex-col gap-3 text-sm md:col-start-1">
          <li className="flex gap-3">
            <LockKeyhole className="mt-0.5 size-4 shrink-0 text-primary" />
            Sans compte ni donnée personnelle : ta clé d&apos;accès sert
            d&apos;identité et de chiffrement.
          </li>
          <li className="flex gap-3">
            <ListTodo className="mt-0.5 size-4 shrink-0 text-primary" />
            Tâches par projet, report automatique, glisser-déposer, semaines
            off.
          </li>
          <li className="flex gap-3">
            <Timer className="mt-0.5 size-4 shrink-0 text-primary" />
            Timer, saisie en deux taps, dictée vocale, récap prêt pour ton
            scrum.
          </li>
          <li className="flex gap-3">
            <Bot className="mt-0.5 size-4 shrink-0 text-primary" />
            CLI et serveur MCP : tes agents lisent et mettent à jour tes
            tâches.
          </li>
        </ul>
      </main>

      <section className="bg-yak-brown text-yak-beige">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-5 py-10 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-2">
            <h2 className="font-display text-2xl font-bold tracking-tight">
              Open source, licence MIT.
            </h2>
            <p className="max-w-prose text-sm text-yak-beige/75">
              Le serveur ne reçoit que des données chiffrées : personne ne
              peut les lire, pas même l&apos;administrateur. Lis le code,
              signale un bug ou héberge ta propre instance.
            </p>
          </div>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-yak-orange px-5 text-[15px] font-semibold text-yak-ink hover:bg-yak-beige focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yak-beige"
          >
            <GithubMark className="size-4" />
            Voir le code sur GitHub
          </a>
        </div>
      </section>

      <footer className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-5 py-4 text-[11px] text-muted-foreground">
        <span>
          Yak, un outil{" "}
          <a
            href="https://huser.network"
            target="_blank"
            rel="noreferrer"
            className="underline-offset-2 hover:underline"
          >
            Huser Networks
          </a>
          , hébergé en Suisse
        </span>
        <span className="font-mono">v{APP_VERSION}</span>
      </footer>
    </div>
  );
}
