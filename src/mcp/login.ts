import { randomBytes, timingSafeEqual } from "node:crypto";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { deriveKeys } from "@/lib/env/crypto";
import { pullBlob } from "@/lib/env/sync";
import { configPath as defaultConfigPath, secretBytes, writeConfig, type McpConfig } from "./config";

type Linked = { kind: McpConfig["kind"]; label: string; secret: string };

export function parseCallback(
  params: URLSearchParams,
  expectedState: string,
): Linked | null {
  const state = Buffer.from(params.get("state") ?? "");
  const expected = Buffer.from(expectedState);
  if (state.length !== expected.length || !timingSafeEqual(state, expected)) return null;
  const kind = params.get("kind");
  const label = params.get("label")?.trim() || "Environnement";
  const secret = params.get("secret")?.trim();
  if ((kind !== "manual" && kind !== "passkey") || !secret) return null;
  return { kind, label, secret };
}

// The key derives fine for any input, so the server is asked: an unknown
// environment answers 404 like a new one, a broken link answers an error.
async function verifyWithServer(config: McpConfig): Promise<boolean> {
  const secret = secretBytes(config);
  if (!secret) return false;
  const { authKey } = await deriveKeys(secret);
  return (await pullBlob(authKey, config.baseUrl)).status !== "error";
}

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function page(res: ServerResponse, status: number, message: string) {
  res.writeHead(status, { "content-type": "text/html; charset=utf-8" });
  res.end(
    `<!doctype html><meta charset="utf-8"><title>Yak</title><p>${escapeHtml(message)}</p>`,
  );
}

async function readBody(req: IncomingMessage): Promise<URLSearchParams> {
  let body = "";
  for await (const chunk of req) body += chunk;
  return new URLSearchParams(body);
}

export type LoginOptions = {
  baseUrl: string;
  port: number;
  timeoutMs: number;
  configPath?: string;
  verify?: (config: McpConfig) => Promise<boolean>;
  onReady: (info: { url: string; port: number; state: string }) => void;
};

export function runLogin(opts: LoginOptions): Promise<McpConfig> {
  const state = randomBytes(32).toString("hex");
  const verify = opts.verify ?? verifyWithServer;
  const baseUrl = opts.baseUrl.replace(/\/+$/, "");

  return new Promise((resolve, reject) => {
    const server = createServer(async (req, res) => {
      const url = new URL(req.url ?? "/", "http://127.0.0.1");
      if (url.pathname !== "/callback" || req.method !== "POST") {
        return page(res, 404, "Introuvable.");
      }
      const linked = parseCallback(await readBody(req), state);
      if (!linked) return page(res, 400, "Lien invalide, relance la commande login.");
      const config: McpConfig = {
        baseUrl,
        envLabel: linked.label,
        kind: linked.kind,
        secret: linked.secret,
      };
      if (!(await verify(config))) return page(res, 400, "Clé refusée.");
      writeConfig(config, opts.configPath ?? defaultConfigPath());
      res.on("finish", finish);
      page(res, 200, `Relié à « ${linked.label} ». Tu peux fermer cet onglet.`);
      resolve(config);
    });

    const timer = setTimeout(() => {
      finish();
      reject(new Error("délai dépassé, relance la commande login"));
    }, opts.timeoutMs);

    function finish() {
      clearTimeout(timer);
      server.close();
      server.closeAllConnections();
    }

    server.on("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    server.listen(opts.port, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : opts.port;
      opts.onReady({ url: `${baseUrl}/lier?port=${port}&state=${state}`, port, state });
    });
  });
}
