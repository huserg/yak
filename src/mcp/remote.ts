import { decryptDoc, deriveKeys, encryptDoc } from "@/lib/env/crypto";
import { mergeDocs } from "@/lib/env/merge";
import { pullBlob, pushBlob } from "@/lib/env/sync";
import { emptyDoc, normalizeDoc, type EnvDoc } from "@/lib/env/types";
import { secretBytes, type McpConfig } from "./config";

// An error whose message is shown to the agent as the tool result.
export class ToolError extends Error {}

export type Remote = {
  load(): Promise<EnvDoc>;
  apply<R>(
    fn: (doc: EnvDoc) => { doc: EnvDoc; error?: string } & R,
  ): Promise<Omit<R, "doc" | "error">>;
};

const MAX_PUSHES = 3;

export async function createRemote(config: McpConfig): Promise<Remote> {
  const secret = secretBytes(config);
  if (!secret) throw new ToolError("clé d'environnement illisible, relance login");
  const { authKey, encKey } = await deriveKeys(secret);

  async function pull(): Promise<{ doc: EnvDoc; version: number }> {
    const result = await pullBlob(authKey, config.baseUrl);
    if (result.status === "empty") return { doc: emptyDoc(), version: 0 };
    if (result.status === "error") throw new ToolError("synchronisation impossible");
    const doc = normalizeDoc(await decryptDoc(result.blob, encKey));
    return { doc, version: result.version };
  }

  return {
    async load() {
      return (await pull()).doc;
    },

    async apply(fn) {
      const { doc, version } = await pull();
      const { doc: changed, error, ...rest } = fn(doc);
      if (error) throw new ToolError(error);
      if (changed === doc) return rest;
      // Same resolution as the web app: last-writer-wins merge, then retry.
      let local = changed;
      let baseVersion = version;
      for (let attempt = 0; attempt < MAX_PUSHES; attempt++) {
        const blob = await encryptDoc(local, encKey);
        const result = await pushBlob(authKey, baseVersion, blob, config.baseUrl);
        if (result.status === "ok") return rest;
        if (result.status === "error") throw new ToolError("synchronisation impossible");
        const remote = normalizeDoc(await decryptDoc(result.blob, encKey));
        local = mergeDocs(local, remote);
        baseVersion = result.version;
      }
      throw new ToolError("conflit de synchronisation");
    },
  };
}
