# Yak

Weekly tracker (tasks and time spent), end-to-end encrypted.

- Reply to the user in French. UI in French. Documentation, code and comments in English.
- bun (never npm). Tests: `bunx vitest run`. Dev: `bun dev`.
- SQLite through Drizzle. Migrations generated with `bunx drizzle-kit generate`, applied automatically at startup (`src/lib/db/client.ts`).
- The server only stores encrypted blobs (`env_blobs`). Server functions that touch the db take it as a parameter (injectable in tests with `createDb(":memory:")`, see `src/lib/server/env-blobs.ts`).
- Public repo: no client, host or infra path names, no email addresses. Neutral examples (acme, globex, initech).
- better-sqlite3 crashes under the Bun runtime: always run Next and db scripts under Node (the Dockerfile builds on node:24-slim for this reason).
- shadcn/ui on Base UI: compose buttons with `render={...}` and `nativeButton={false}`, no `asChild`.
