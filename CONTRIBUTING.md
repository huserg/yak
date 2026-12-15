# Contribuer à Yak

Merci de ton intérêt. Les issues et les pull requests sont les bienvenues.

## Avant de commencer

- Un bug : ouvre une issue avec les étapes pour le reproduire.
- Une évolution : ouvre d'abord une issue pour en discuter, avant d'écrire le code.
- Une faille de sécurité : jamais en issue publique, voir [SECURITY.md](SECURITY.md).

## Environnement de développement

Prérequis : [bun](https://bun.sh) et Node.js 24+.

```bash
bun install
bun dev            # http://localhost:3000
bunx vitest run    # tests
bunx eslint .      # lint
```

Next.js et tout ce qui touche la base SQLite tournent sous Node : better-sqlite3 ne fonctionne pas
sous le runtime Bun. Bun sert uniquement de gestionnaire de paquets.

Après un `bun add` ou un `bun remove`, mets aussi à jour `package-lock.json` avec
`npm install --package-lock-only`.

Les migrations Drizzle se génèrent avec `bunx drizzle-kit generate` et s'appliquent au démarrage.

## Conventions

- UI et documentation en français, code, commentaires et messages de commit en anglais.
- Toutes les données restent chiffrées côté client : le serveur ne reçoit et ne stocke que des
  blobs chiffrés. Une contribution ne doit jamais envoyer de donnée en clair au serveur.
- Les constantes de dérivation de `src/lib/env/crypto.ts` ne changent jamais : elles rendraient
  illisibles tous les environnements existants.
- Tailwind et shadcn/ui (basé sur Base UI) pour le style, pas de style inline.
- Exemples neutres dans le code, les tests et la documentation (acme, globex, initech).
- Un test accompagne chaque correction de bug et chaque nouvelle logique.

## Pull requests

- Branche depuis `develop` et vise `develop`. `master` suit les releases.
- Une pull request traite un seul sujet.
- Messages de commit courts, au présent, qui décrivent le changement (style changelog).
- Les tests et le lint passent (la CI les lance).
- N'ajoute pas d'entrée au changelog : elle est écrite à la release.

En contribuant, tu acceptes que ta contribution soit publiée sous la [licence MIT](LICENSE).
