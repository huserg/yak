// Access-key cryptography. The 160-bit master key is the user's identity
// AND the root of encryption: HKDF derives an auth identifier (sent to the
// server) and an AES-256-GCM key (never leaves the client). WebCrypto only.
import type { EnvDoc } from "./types";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"; // RFC 4648 base32
const KEY_BYTES = 20; // 160 bits -> 32 base32 chars -> 8 groups of 4

export function generateKey(): Uint8Array {
  const bytes = new Uint8Array(KEY_BYTES);
  crypto.getRandomValues(bytes);
  return bytes;
}

export function formatKey(key: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let out = "";
  for (const byte of key) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  return out.match(/.{1,4}/g)!.join("-");
}

export function parseKey(input: string): Uint8Array | null {
  const cleaned = input.toUpperCase().replace(/[^A-Z2-7]/g, "");
  if (cleaned.length !== (KEY_BYTES * 8) / 5) return null;
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (const char of cleaned) {
    const index = ALPHABET.indexOf(char);
    if (index === -1) return null;
    value = (value << 5) | index;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return new Uint8Array(bytes);
}

async function hkdf(
  key: Uint8Array,
  info: string,
  length: number,
): Promise<ArrayBuffer> {
  const material = await crypto.subtle.importKey(
    "raw",
    key as BufferSource,
    "HKDF",
    false,
    ["deriveBits"],
  );
  return crypto.subtle.deriveBits(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: new TextEncoder().encode("pos-tracker-v1"),
      info: new TextEncoder().encode(info),
    },
    material,
    length * 8,
  );
}

export type DerivedKeys = { authKey: string; encKey: CryptoKey };

export async function deriveKeys(key: Uint8Array): Promise<DerivedKeys> {
  const authBits = await hkdf(key, "pos-auth", 32);
  const authKey = Array.from(new Uint8Array(authBits))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  const encBits = await hkdf(key, "pos-enc", 32);
  const encKey = await crypto.subtle.importKey(
    "raw",
    encBits,
    { name: "AES-GCM" },
    false,
    ["encrypt", "decrypt"],
  );
  return { authKey, encKey };
}

export function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

export function fromBase64(text: string): Uint8Array {
  return Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
}

// --- Passkeys (WebAuthn + PRF) --------------------------------------------
// The passkey's PRF output is the environment's master secret: the browser
// stores and syncs the passkey, biometrics unlock it, nothing to copy.
// No server-side WebAuthn ceremony is needed — we only use PRF material.

const PRF_SALT = new TextEncoder().encode("pos-tracker-prf-v1");

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function prfResults(credential: any): Uint8Array | null {
  const results = credential?.getClientExtensionResults?.()?.prf?.results;
  if (!results?.first) return null;
  return new Uint8Array(results.first as ArrayBuffer);
}

export async function passkeySupported(): Promise<boolean> {
  try {
    return (
      typeof PublicKeyCredential !== "undefined" &&
      (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())
    );
  } catch {
    return false;
  }
}

export type PasskeySecret = { secret: Uint8Array; credentialId: string };

// Step 1: create the passkey and report whether PRF is supported. The
// secret itself is derived later by an explicit get() on a user gesture
// (chaining two ceremonies silently confuses users and some platforms).
export async function createPasskey(
  envName: string,
): Promise<{ credentialId: string; prfEnabled: boolean } | { error: string }> {
  try {
    const credential = (await navigator.credentials.create({
      publicKey: {
        challenge: crypto.getRandomValues(new Uint8Array(32)),
        rp: { name: "Yak" },
        user: {
          id: crypto.getRandomValues(new Uint8Array(16)),
          name: envName,
          displayName: envName,
        },
        pubKeyCredParams: [
          { type: "public-key", alg: -7 },
          { type: "public-key", alg: -257 },
        ],
        authenticatorSelection: {
          residentKey: "required",
          userVerification: "required",
        },
        extensions: { prf: { eval: { first: PRF_SALT } } },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } as any,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    })) as any;
    if (!credential) return { error: "création annulée" };
    const credentialId = toBase64(new Uint8Array(credential.rawId));
    const prfEnabled =
      credential.getClientExtensionResults?.()?.prf?.enabled === true ||
      prfResults(credential) !== null;
    return { credentialId, prfEnabled };
  } catch (e) {
    const name = e instanceof DOMException ? e.name : "erreur";
    return { error: `création annulée (${name})` };
  }
}

// Step 2 (and unlock): derive the secret via get(). Never trust the PRF
// output of create() — hmac-secret can yield a different value there.
export async function getPasskeySecret(
  credentialId?: string,
  rpId?: string,
): Promise<PasskeySecret | { error: string }> {
  try {
    const credential = (await navigator.credentials.get({
      publicKey: {
        challenge: crypto.getRandomValues(new Uint8Array(32)),
        rpId,
        userVerification: "required",
        allowCredentials: credentialId
          ? [{ type: "public-key", id: fromBase64(credentialId) as BufferSource }]
          : [],
        extensions: { prf: { eval: { first: PRF_SALT } } },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } as any,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    })) as any;
    if (!credential) return { error: "aucune clé d'accès" };
    const secret = prfResults(credential);
    if (!secret) {
      return {
        error:
          "cette clé d'accès ne fournit pas de secret PRF — gestionnaire non compatible, utilise la clé manuelle",
      };
    }
    return {
      secret,
      credentialId: toBase64(new Uint8Array(credential.rawId)),
    };
  } catch (e) {
    const name = e instanceof DOMException ? e.name : "erreur";
    return { error: `échec (${name})` };
  }
}

export async function encryptDoc(doc: EnvDoc, encKey: CryptoKey): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plaintext = new TextEncoder().encode(JSON.stringify(doc));
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    encKey,
    plaintext,
  );
  return `${toBase64(iv)}.${toBase64(new Uint8Array(ciphertext))}`;
}

// Native credential manager bridge (Credential Management API where
// available — Chrome/Edge/Android; Safari and Firefox rely on plain
// form autofill instead).
type PasswordCredentialCtor = new (init: {
  id: string;
  name?: string;
  password: string;
}) => Credential;

export async function storeKeyCredential(
  label: string,
  keyString: string,
): Promise<void> {
  try {
    const Ctor = (window as unknown as Record<string, unknown>)
      .PasswordCredential as PasswordCredentialCtor | undefined;
    if (!Ctor || !navigator.credentials?.store) return;
    await navigator.credentials.store(
      new Ctor({ id: `pos-tracker · ${label}`, name: label, password: keyString }),
    );
  } catch {
    // User dismissed or unsupported — silent.
  }
}

export async function requestKeyCredential(): Promise<{
  keyString: string;
  label: string;
} | null> {
  try {
    if (!navigator.credentials?.get) return null;
    const credential = (await navigator.credentials.get({
      password: true,
      mediation: "optional",
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any)) as (Credential & { password?: string; name?: string }) | null;
    if (credential?.password) {
      return {
        keyString: credential.password,
        label: credential.name ?? "Environnement",
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function decryptDoc(blob: string, encKey: CryptoKey): Promise<EnvDoc> {
  const [ivPart, dataPart] = blob.split(".");
  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromBase64(ivPart) as BufferSource },
    encKey,
    fromBase64(dataPart) as BufferSource,
  );
  return JSON.parse(new TextDecoder().decode(plaintext)) as EnvDoc;
}
