// Local registry of remembered environments (IndexedDB via idb-keyval).
// The access key is remembered so switching stays painless; "logoff"
// forgets the key and the cached document (local blackout).
import { del, get, set } from "idb-keyval";
import type { EnvDoc } from "./types";

export type EnvEntry = {
  id: string;
  label: string;
  // Manual access key (base32) or passkey-derived secret.
  kind?: "manual" | "passkey";
  keyString?: string;
  secretB64?: string;
  credentialId?: string;
};

const ENVS = "pos-envs";
const ACTIVE = "pos-active-env";
const cacheKey = (id: string) => `pos-doc-${id}`;

export async function listEnvs(): Promise<EnvEntry[]> {
  return (await get<EnvEntry[]>(ENVS)) ?? [];
}

export async function saveEnv(entry: EnvEntry): Promise<void> {
  const envs = (await listEnvs()).filter((e) => e.id !== entry.id);
  await set(ENVS, [...envs, entry]);
}

export async function renameEnv(id: string, label: string): Promise<void> {
  const envs = await listEnvs();
  await set(
    ENVS,
    envs.map((e) => (e.id === id ? { ...e, label } : e)),
  );
}

export async function forgetEnv(id: string): Promise<void> {
  const envs = await listEnvs();
  await set(
    ENVS,
    envs.filter((e) => e.id !== id),
  );
  await del(cacheKey(id));
  if ((await getActiveEnvId()) === id) await del(ACTIVE);
}

export async function getActiveEnvId(): Promise<string | null> {
  return (await get<string>(ACTIVE)) ?? null;
}

export async function setActiveEnvId(id: string | null): Promise<void> {
  if (id === null) await del(ACTIVE);
  else await set(ACTIVE, id);
}

export type CachedDoc = { doc: EnvDoc; version: number };

export async function getCachedDoc(id: string): Promise<CachedDoc | null> {
  return (await get<CachedDoc>(cacheKey(id))) ?? null;
}

export async function setCachedDoc(
  id: string,
  cached: CachedDoc,
): Promise<void> {
  await set(cacheKey(id), cached);
}
