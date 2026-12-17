# Contributing to Yak

Thanks for your interest. Issues and pull requests are welcome.

## Before you start

- A bug: open an issue with the steps to reproduce it.
- A feature: open an issue to discuss it first, before writing code.
- A security issue: never in a public issue, see [SECURITY.md](SECURITY.md).

## Development environment

Requirements: [bun](https://bun.sh) and Node.js 24+.

```bash
bun install
bun dev            # http://localhost:3000
bunx vitest run    # tests
bunx eslint .      # lint
```

Next.js and anything that touches the SQLite database run under Node: better-sqlite3 does not
work under the Bun runtime. Bun is only the package manager.

After a `bun add` or a `bun remove`, also update `package-lock.json` with
`npm install --package-lock-only`.

Drizzle migrations are generated with `bunx drizzle-kit generate` and applied at startup.

## Conventions

- The interface is in French. Documentation, code, comments and commit messages are in English.
- All data stays encrypted on the client: the server only receives and stores encrypted blobs.
  A contribution must never send plaintext data to the server.
- The derivation constants in `src/lib/env/crypto.ts` never change: changing them would make
  every existing environment unreadable.
- Tailwind and shadcn/ui (on Base UI) for styling, no inline styles.
- Neutral examples in code, tests and documentation (acme, globex, initech).
- Every bug fix and every new piece of logic comes with a test.

## Pull requests

- Branch from `develop` and target `develop`. `master` follows releases.
- One pull request covers one topic.
- Short commit messages in the present tense that describe the change (changelog style).
- Tests and lint pass (CI runs them).
- Do not add a changelog entry: it is written at release time.

By contributing, you agree that your contribution is published under the [MIT license](LICENSE).
