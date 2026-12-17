# Yak

> Yak shaving... or not!

Weekly tracker: tasks by project with automatic carry-over, quick time entry (`1h acme pos`),
a recap to copy into Float and a Monday summary. The interface is in French.

## Requirements

- [bun](https://bun.sh)
- Node.js 24+ (Next.js runtime)

## Setup

```bash
bun install
bun dev
```

The app runs on http://localhost:3000. Access goes through encrypted environments, unlocked by
a passkey (WebAuthn + PRF) or a manual key. The server holds no plaintext data (`env_blobs`
only).

## Tests

```bash
bunx vitest run
```

## Self-hosting (Docker)

```bash
docker compose up -d --build
```

The SQLite database is persisted in `./data/` (volume mounted on `/data`): backing up this folder
is enough. The server only stores encrypted blobs.

Before exposing your own instance, adapt the pages in `src/app/terms` and `src/app/privacy`
(they describe the official instance) and the origins in `src/lib/hosts.ts`.

Put the instance behind a reverse proxy that appends the client address to `X-Forwarded-For`
(Caddy, nginx, Traefik). Per-client limits read this header from the right: proxies on private
addresses and a Cloudflare node are skipped, the next entry is the client. Anything further left
comes from the client and is ignored.

`YAK_MAX_ENVIRONMENTS` sets how many environments the instance stores (50 by default). When the
instance is full, environments never modified since creation and neither read nor written for
30 days are deleted to make room: the browser that created them sends them again the next time
it opens.

## Agents (CLI and MCP)

Any agent discovers Yak through `/.well-known/agent-skills/index.json` and `/llms.txt`.
The `yak.mjs` CLI (a single file, Node 20+) encrypts locally: the server still only sees
ciphertext.

```bash
curl -fsSL https://yak.huser.network/yak.mjs -o yak.mjs
export YAK_KEY=…              # Réglages (Settings), « Clé pour un agent » (agent key)
node yak.mjs tools
node yak.mjs list_tasks '{"week":"2026-W51"}'
```

Without `YAK_KEY`: `node yak.mjs login` (a link to open in the browser where the environment is
open, through an `ssh -L 47823:127.0.0.1:47823 <host>` tunnel from a remote machine) or
`node yak.mjs login --key` (key read from stdin). Config: `~/.config/yak/config.json` (0600).

MCP server: `claude mcp add yak -- node /path/to/yak.mjs serve`, or for opencode
`{ "mcp": { "yak": { "type": "local", "command": ["node", "/path/to/yak.mjs", "serve"] } } }`.

The bundle is built by `npm run build:cli` (run by `prebuild`) from `src/mcp/`.

## Time entry format

One line per entry, multi-line paste supported:

```
1h acme pos
2,5h globex stats
1h30 initech meeting
45m umbrella
```

Duration (`1h`, `2,5h`, `1h30`, `45m`), then project, then an optional label. The day is picked
with the Monday to Sunday chips.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Security issues: [SECURITY.md](SECURITY.md).

## License

MIT, see [LICENSE](LICENSE).
