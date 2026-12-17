# Yak

Weekly tracker (tasks and time spent), end-to-end encrypted.

- UI in French. Documentation, code, comments and commit messages in English.
- bun (never npm). Tests: `bunx vitest run`. Dev: `bun dev`.
- SQLite through Drizzle. Migrations generated with `bunx drizzle-kit generate`, applied automatically at startup (`src/lib/db/client.ts`).
- The server only stores encrypted blobs (`env_blobs`). Server functions that touch the db take it as a parameter (injectable in tests with `createDb(":memory:")`, see `src/lib/server/env-blobs.ts`).
- Public repo: no client, host or infra path names, no email addresses. Neutral examples (acme, globex, initech).
- better-sqlite3 crashes under the Bun runtime: always run Next and db scripts under Node (the Dockerfile builds on node:24-slim for this reason).
- shadcn/ui on Base UI: compose buttons with `render={...}` and `nativeButton={false}`, no `asChild`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
