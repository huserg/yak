"use client";

// Environment store: holds the active environment's document in memory,
// persists it to IndexedDB and syncs it (encrypted) with the server.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import * as mutations from "./mutations";
import {
  createPasskey,
  decryptDoc,
  deriveKeys,
  encryptDoc,
  formatKey,
  fromBase64,
  generateKey,
  getPasskeySecret,
  parseKey,
  toBase64,
} from "./crypto";
import { mergeDocs } from "./merge";
import {
  forgetEnv,
  getActiveEnvId,
  getCachedDoc,
  listEnvs,
  renameEnv,
  saveEnv,
  setActiveEnvId,
  setCachedDoc,
  type EnvEntry,
} from "./registry";
import { pullBlob, pushBlob } from "./sync";
import { emptyDoc, normalizeDoc, uid, type EnvDoc } from "./types";
import { currentWeekId } from "@/lib/week";

export type SyncState = "idle" | "syncing" | "offline" | "error";

type ActiveEnv = EnvEntry & { authKey: string; encKey: CryptoKey };

type EnvContextValue = {
  ready: boolean;
  envs: EnvEntry[];
  active: ActiveEnv | null;
  doc: EnvDoc | null;
  syncState: SyncState;
  createEnv: (label: string) => Promise<string>;
  createEnvPasskey: (
    label: string,
  ) => Promise<{ error?: string; credentialId?: string }>;
  completePasskey: (
    credentialId: string,
    label: string,
  ) => Promise<{ error?: string }>;
  unlockPasskey: (rpId?: string) => Promise<{ error?: string }>;
  enterKey: (keyString: string, label?: string) => Promise<{ error?: string }>;
  switchEnv: (id: string) => Promise<void>;
  closeEnv: () => Promise<void>;
  logoffEnv: (id: string) => Promise<void>;
  renameEnvLabel: (id: string, label: string) => Promise<void>;
  mutate: (fn: (doc: EnvDoc) => EnvDoc) => void;
  mutateWithResult: <R>(
    fn: (doc: EnvDoc) => { doc: EnvDoc } & R,
  ) => Omit<{ doc: EnvDoc } & R, "doc">;
};

const EnvContext = createContext<EnvContextValue | null>(null);

export function useEnv(): EnvContextValue {
  const value = useContext(EnvContext);
  if (!value) throw new Error("useEnv outside provider");
  return value;
}

export { mutations };

export function EnvProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [envs, setEnvs] = useState<EnvEntry[]>([]);
  const [active, setActive] = useState<ActiveEnv | null>(null);
  const [doc, setDoc] = useState<EnvDoc | null>(null);
  const [syncState, setSyncState] = useState<SyncState>("idle");
  const versionRef = useRef(0);
  const pushTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const docRef = useRef<EnvDoc | null>(null);
  const activeRef = useRef<ActiveEnv | null>(null);
  useLayoutEffect(() => {
    docRef.current = doc;
    activeRef.current = active;
  }, [doc, active]);

  // Bumped at the start of every activation/close so async continuations
  // started for a previous environment can detect they were superseded.
  const switchEpoch = useRef(0);

  const persist = useCallback(
    async (envId: string, next: EnvDoc, version: number) => {
      await setCachedDoc(envId, { doc: next, version });
    },
    [],
  );

  const pushNow = useCallback(async () => {
    const env = activeRef.current;
    let current = docRef.current;
    if (!env || !current) return;
    // An environment switch can land while this push is in flight. The env,
    // doc and version are captured once here; after every await the active
    // environment is re-checked before touching anything shared (docRef,
    // versionRef, the UI). Without this, the final persist used to re-read
    // docRef.current after the network await and write the NEW environment's
    // document into the OLD environment's cache — the two documents then
    // merged on the next activation, mixing tasks across environments.
    let version = versionRef.current;
    const stillActive = () => activeRef.current?.id === env.id;
    setSyncState("syncing");
    const blob = await encryptDoc(current, env.encKey);
    let result = await pushBlob(env.authKey, version, blob);
    if (result.status === "conflict") {
      try {
        const remote = normalizeDoc(await decryptDoc(result.blob, env.encKey));
        if (!stillActive()) return;
        current = mergeDocs(docRef.current ?? current, remote);
        version = result.version;
        versionRef.current = version;
        setDoc(current);
        docRef.current = current;
        await persist(env.id, current, version);
        const mergedBlob = await encryptDoc(current, env.encKey);
        result = await pushBlob(env.authKey, version, mergedBlob);
      } catch {
        if (stillActive()) setSyncState("error");
        return;
      }
    }
    if (result.status === "ok") {
      version = result.version;
      if (stillActive()) {
        versionRef.current = version;
        current = docRef.current ?? current;
      }
      await persist(env.id, current, version);
      if (stillActive()) setSyncState("idle");
    } else if (stillActive()) {
      setSyncState(navigator.onLine ? "error" : "offline");
    }
  }, [persist]);

  const schedulePush = useCallback(() => {
    if (pushTimer.current) clearTimeout(pushTimer.current);
    pushTimer.current = setTimeout(() => {
      void pushNow();
    }, 1500);
  }, [pushNow]);

  const applyDoc = useCallback(
    (next: EnvDoc) => {
      setDoc(next);
      docRef.current = next;
      const env = activeRef.current;
      if (env) {
        void persist(env.id, next, versionRef.current);
        schedulePush();
      }
    },
    [persist, schedulePush],
  );

  const mutate = useCallback(
    (fn: (doc: EnvDoc) => EnvDoc) => {
      const current = docRef.current;
      if (!current) return;
      const next = fn(current);
      if (next !== current) applyDoc(next);
    },
    [applyDoc],
  );

  const mutateWithResult = useCallback(
    <R,>(fn: (doc: EnvDoc) => { doc: EnvDoc } & R) => {
      const current = docRef.current;
      if (!current) throw new Error("no active document");
      const { doc: next, ...rest } = fn(current);
      if (next !== current) applyDoc(next);
      return rest as Omit<{ doc: EnvDoc } & R, "doc">;
    },
    [applyDoc],
  );

  const activate = useCallback(
    async (entry: EnvEntry) => {
      const key =
        entry.kind === "passkey"
          ? entry.secretB64
            ? fromBase64(entry.secretB64)
            : null
          : parseKey(entry.keyString ?? "");
      if (!key) return;
      const epoch = ++switchEpoch.current;
      const alive = () => epoch === switchEpoch.current;
      // Flush the outgoing environment's pending debounced push before any
      // ref changes. pushNow captures its env and doc synchronously, so the
      // flush completes correctly in the background even across the switch.
      if (pushTimer.current) {
        clearTimeout(pushTimer.current);
        pushTimer.current = null;
        void pushNow();
      }
      const derived = await deriveKeys(key);
      if (!alive()) return;
      const activeEnv: ActiveEnv = { ...entry, ...derived };
      setActive(activeEnv);
      activeRef.current = activeEnv;
      // The doc and the active env must always designate the same
      // environment: the previous doc is cleared in the same breath, so a
      // late mutation (delayed commits, unmount flushes) is a no-op instead
      // of writing the old document under the new environment's id.
      setDoc(null);
      docRef.current = null;
      await setActiveEnvId(entry.id);
      if (!alive()) return;

      const cached = await getCachedDoc(entry.id);
      if (!alive()) return;
      versionRef.current = cached?.version ?? 0;
      let current = normalizeDoc(cached?.doc ?? emptyDoc());
      setDoc(current);
      docRef.current = current;

      const remote = await pullBlob(derived.authKey);
      if (!alive()) return;
      if (remote.status === "ok") {
        try {
          const remoteDoc = normalizeDoc(await decryptDoc(remote.blob, derived.encKey));
          if (!alive()) return;
          current = cached ? mergeDocs(current, remoteDoc) : remoteDoc;
          versionRef.current = remote.version;
          setDoc(current);
          docRef.current = current;
          await persist(entry.id, current, remote.version);
          setSyncState("idle");
        } catch {
          setSyncState("error");
        }
      } else if (remote.status === "empty") {
        await pushNow();
      } else {
        setSyncState(navigator.onLine ? "error" : "offline");
      }
      if (!alive()) return;
      // Materialize weekly recurring tasks for the current week.
      if (docRef.current) {
        const ensured = mutations.ensureRecurring(
          docRef.current,
          currentWeekId(),
        );
        if (ensured !== docRef.current) {
          setDoc(ensured);
          docRef.current = ensured;
          await persist(entry.id, ensured, versionRef.current);
          if (!alive()) return;
        }
      }
      // Reconciliation push: local cache may hold changes whose debounced
      // push was lost to a page reload.
      schedulePush();
      // The environment name lives in the encrypted document; keep the
      // local registry label in sync for the pre-unlock list.
      const docName = docRef.current?.settings.name;
      if (docName && docName !== entry.label) {
        await renameEnv(entry.id, docName);
        if (!alive()) return;
        setEnvs(await listEnvs());
        setActive((prev) =>
          prev && prev.id === entry.id ? { ...prev, label: docName } : prev,
        );
      }
    },
    [persist, pushNow, schedulePush],
  );

  useEffect(() => {
    void (async () => {
      const list = await listEnvs();
      setEnvs(list);
      const activeId = await getActiveEnvId();
      const entry = list.find((e) => e.id === activeId);
      if (entry) await activate(entry);
      setReady(true);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    function onFocus() {
      const env = activeRef.current;
      if (env) void pushNow();
    }
    // Flush when the tab goes to background: debounced pushes don't
    // survive reloads or closes.
    function onHidden() {
      if (document.visibilityState === "hidden" && activeRef.current) {
        if (pushTimer.current) clearTimeout(pushTimer.current);
        void pushNow();
      }
    }
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onHidden);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onHidden);
    };
  }, [pushNow]);

  const createEnv = useCallback(
    async (label: string) => {
      const key = generateKey();
      const keyString = formatKey(key);
      const entry: EnvEntry = { id: uid(), label: label || "Perso", keyString };
      await saveEnv(entry);
      setEnvs(await listEnvs());
      await activate(entry);
      return keyString;
    },
    [activate],
  );

  const finishEnter = useCallback(
    async (entry: EnvEntry) => {
      await saveEnv(entry);
      setEnvs(await listEnvs());
      await activate(entry);
      // Fresh environment: persist its name inside the encrypted document.
      // Only if this environment is still the active one — another switch
      // may have superseded the activation above.
      if (
        activeRef.current?.id === entry.id &&
        docRef.current &&
        !docRef.current.settings.name
      ) {
        const named = mutations.setEnvName(docRef.current, entry.label);
        setDoc(named);
        docRef.current = named;
        await persist(entry.id, named, versionRef.current);
        schedulePush();
      }
    },
    [activate, persist, schedulePush],
  );

  const enterKey = useCallback(
    async (keyString: string, label = "Environnement") => {
      const key = parseKey(keyString);
      if (!key) return { error: "clé invalide" };
      const formatted = formatKey(key);
      const existing = (await listEnvs()).find(
        (e) => e.keyString === formatted,
      );
      await finishEnter(
        existing ?? { id: uid(), label, kind: "manual", keyString: formatted },
      );
      return {};
    },
    [finishEnter],
  );

  // Step 1: create the passkey; the UI then asks for a second gesture to
  // derive the secret (completePasskey).
  const createEnvPasskey = useCallback(async (label: string) => {
    const result = await createPasskey(label);
    if ("error" in result) return { error: result.error };
    if (!result.prfEnabled) {
      return {
        error:
          "Ce gestionnaire de passkeys (ex : Dashlane) ne fournit pas de secret de chiffrement (PRF). " +
          "Deux options : recommence en choisissant Windows Hello / Google / iCloud dans le sélecteur, " +
          "ou utilise la clé manuelle — tu peux la ranger dans ton gestionnaire comme un mot de passe. " +
          "Pense à supprimer la passkey qui vient d'être créée, elle est inutilisable.",
      };
    }
    return { credentialId: result.credentialId };
  }, []);

  const completePasskey = useCallback(
    async (credentialId: string, label: string) => {
      const result = await getPasskeySecret(credentialId);
      if ("error" in result) return { error: result.error };
      await finishEnter({
        id: uid(),
        label,
        kind: "passkey",
        secretB64: toBase64(result.secret),
        credentialId: result.credentialId,
      });
      return {};
    },
    [finishEnter],
  );

  const unlockPasskey = useCallback(async (rpId?: string) => {
    const result = await getPasskeySecret(undefined, rpId);
    if ("error" in result) return { error: result.error };
    const existing = (await listEnvs()).find(
      (e) => e.credentialId === result.credentialId,
    );
    await finishEnter(
      existing ?? {
        id: uid(),
        label: "Environnement",
        kind: "passkey",
        secretB64: toBase64(result.secret),
        credentialId: result.credentialId,
      },
    );
    return {};
  }, [finishEnter]);

  const switchEnv = useCallback(
    async (id: string) => {
      const entry = (await listEnvs()).find((e) => e.id === id);
      if (entry) await activate(entry);
    },
    [activate],
  );

  const closeEnv = useCallback(async () => {
    switchEpoch.current++;
    if (pushTimer.current) clearTimeout(pushTimer.current);
    if (activeRef.current) await pushNow();
    await setActiveEnvId(null);
    setActive(null);
    activeRef.current = null;
    setDoc(null);
    docRef.current = null;
  }, [pushNow]);

  const logoffEnv = useCallback(
    async (id: string) => {
      // Flush before forgetting the active environment, otherwise the
      // last edits would never reach the server.
      if (activeRef.current?.id === id) {
        switchEpoch.current++;
        if (pushTimer.current) clearTimeout(pushTimer.current);
        await pushNow();
      }
      await forgetEnv(id);
      setEnvs(await listEnvs());
      if (activeRef.current?.id === id) {
        setActive(null);
        activeRef.current = null;
        setDoc(null);
        docRef.current = null;
      }
    },
    [pushNow],
  );

  const renameEnvLabel = useCallback(async (id: string, label: string) => {
    await renameEnv(id, label);
    setEnvs(await listEnvs());
    setActive((current) =>
      current && current.id === id ? { ...current, label } : current,
    );
  }, []);

  return (
    <EnvContext.Provider
      value={{
        ready,
        envs,
        active,
        doc,
        syncState,
        createEnv,
        createEnvPasskey,
        completePasskey,
        unlockPasskey,
        enterKey,
        switchEnv,
        closeEnv,
        logoffEnv,
        renameEnvLabel,
        mutate,
        mutateWithResult,
      }}
    >
      {children}
    </EnvContext.Provider>
  );
}
