import { spawn } from "node:child_process";
import { parseArgs } from "node:util";
import { z } from "zod";
import { deriveKeys } from "@/lib/env/crypto";
import { parseAgentKey } from "@/lib/env/agent-key";
import { linkCode } from "@/lib/link-params";
import { pullBlob } from "@/lib/env/sync";
import { configPath, deleteConfig, secretBytes, writeConfig } from "./config";
import { runLogin } from "./login";
import { createRemote, ToolError } from "./remote";
import { DEFAULT_URL, resolveConfig, runTool } from "./run-tool";
import { startServer } from "./server";
import { TOOL_DEFS } from "./tool-defs";
import { createHandlers } from "./tools";

const DEFAULT_PORT = 47823;
const LOGIN_TIMEOUT_MS = 5 * 60_000;
const NOT_LINKED =
  "Aucun environnement : définis YAK_KEY (Réglages, Clé pour un agent) ou lance `node yak.mjs login`";

const USAGE = `usage: node yak.mjs <command>
  tools                                 list tools and their JSON arguments
  <tool> ['<json>']                     run a tool, prints JSON (e.g. list_tasks '{"week":"2026-W51"}')
  serve                                 MCP server over stdio
  login [--url URL] [--port N]          link the environment open in the browser
  login --key [--url URL]               link with a key from Settings read on stdin, no browser
  logout                                forget the linked environment
  status                                show the linked environment
environment: YAK_KEY (agent key), YAK_URL, YAK_CONFIG`;

// Read on each call so a login done while an MCP client runs is picked up.
async function getRemote() {
  const config = resolveConfig(process.env);
  if (!config) throw new ToolError(NOT_LINKED);
  return createRemote(config);
}

// Never from argv: it would show in `ps` and in the shell history.
async function readKeyFromStdin(): Promise<string> {
  if (!process.stdin.isTTY) {
    let text = "";
    for await (const chunk of process.stdin) text += chunk;
    return text.trim();
  }
  return readHiddenLine("Clé pour un agent : ");
}

// Raw mode keeps the terminal from echoing the key as it is typed or pasted.
function readHiddenLine(prompt: string): Promise<string> {
  const stdin = process.stdin;
  process.stderr.write(prompt);
  stdin.setRawMode(true);
  stdin.setEncoding("utf8");
  stdin.resume();
  return new Promise((resolve, reject) => {
    let text = "";
    const done = (error?: Error) => {
      stdin.off("data", onData);
      stdin.setRawMode(false);
      stdin.pause();
      process.stderr.write("\n");
      if (error) reject(error);
      else resolve(text.trim());
    };
    const onData = (chunk: string) => {
      for (const char of chunk) {
        if (char === "\r" || char === "\n") return done();
        if (char === "\u0003" || char === "\u0004") return done(new Error("annulé"));
        if (char === "\u007f" || char === "\b") text = text.slice(0, -1);
        else text += char;
      }
    };
    stdin.on("data", onData);
  });
}

async function login(args: string[]) {
  const { values } = parseArgs({
    args,
    options: { url: { type: "string" }, port: { type: "string" }, key: { type: "boolean" } },
  });
  const baseUrl = (values.url ?? DEFAULT_URL).replace(/\/+$/, "");
  if (values.key) {
    const text = await readKeyFromStdin();
    if (!parseAgentKey(text)) throw new Error("clé illisible");
    const config = resolveConfig({ YAK_KEY: text, YAK_URL: baseUrl });
    writeConfig({ ...config!, envLabel: "Clé pour un agent" });
    console.log(`Environnement enregistré (${configPath()}).`);
    return;
  }
  const port = Number(values.port ?? DEFAULT_PORT);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) {
    throw new Error("port invalide (1024 à 65535)");
  }
  const config = await runLogin({
    baseUrl,
    port,
    timeoutMs: LOGIN_TIMEOUT_MS,
    onReady: ({ url, state }) => {
      console.log(`Ouvre ce lien dans le navigateur où l'environnement est ouvert :\n\n  ${url}\n`);
      console.log(`Code de vérification affiché par la page : ${linkCode(state)}\n`);
      console.log(`Session distante : ssh -L ${port}:127.0.0.1:${port} <hôte>\n`);
      if (process.env.DISPLAY || process.env.WAYLAND_DISPLAY) {
        spawn("xdg-open", [url], { stdio: "ignore", detached: true })
          .on("error", () => {})
          .unref();
      }
    },
  });
  console.log(`Relié à « ${config.envLabel} » (${configPath()}).`);
}

async function status() {
  const config = resolveConfig(process.env);
  if (!config) {
    console.log(NOT_LINKED);
    return;
  }
  const secret = secretBytes(config);
  const sync = secret
    ? (await pullBlob((await deriveKeys(secret)).authKey, config.baseUrl)).status
    : "clé illisible";
  console.log(`${config.envLabel} sur ${config.baseUrl} : ${sync}`);
}

async function main() {
  const [command, ...args] = process.argv.slice(2);
  switch (command) {
    case "serve":
      return startServer(getRemote);
    case "login":
      return login(args);
    case "logout":
      console.log(deleteConfig() ? "Environnement oublié." : "Aucun environnement lié.");
      return;
    case "status":
      return status();
    case "tools":
      console.log(JSON.stringify(TOOL_DEFS.map((d) => ({
        name: d.name,
        description: d.description,
        arguments: z.toJSONSchema(z.object(d.input)),
      })), null, 2));
      return;
    case undefined:
    case "help":
    case "--help":
      console.error(USAGE);
      process.exit(command ? 0 : 1);
    default:
      console.log(JSON.stringify(await runTool(createHandlers(getRemote), command, args[0])));
  }
}

main().catch((error: Error) => {
  console.error(error instanceof ToolError ? error.message : `erreur : ${error.message}`);
  process.exit(1);
});
