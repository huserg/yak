# Yak

Suivi hebdomadaire (tâches + temps passé), chiffré de bout en bout.

- Répondre en français ; UI en français ; code et commentaires en anglais.
- bun (jamais npm). Tests : `bunx vitest run`. Dev : `bun dev`.
- SQLite via Drizzle ; migrations générées avec `bunx drizzle-kit generate`, appliquées automatiquement au démarrage (`src/lib/db/client.ts`).
- Les fonctions de `src/lib/db/queries.ts` prennent la db en paramètre (injectables en test avec `createDb(":memory:")`).
- better-sqlite3 crashe sous le runtime Bun : toujours exécuter Next et les scripts qui touchent la db sous Node (le Dockerfile build sous node:24-slim pour cette raison).
- shadcn/ui basé sur Base UI : composition de boutons via `render={...}` + `nativeButton={false}`, pas de `asChild`.
