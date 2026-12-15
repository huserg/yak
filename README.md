# Yak

> Yak shaving... or not!

Suivi hebdomadaire : tâches par projet avec report automatique, saisie rapide du temps passé (`1h acme pos`), récap pour insertion dans Float et résumé du lundi.

## Prérequis

- [bun](https://bun.sh)
- Node.js 24+ (runtime de Next.js)

## Setup

```bash
bun install
bun dev
```

L'app tourne sur http://localhost:3000. Accès par environnement chiffré :
clé d'accès (passkey WebAuthn + PRF) ou clé manuelle — aucune donnée en
clair côté serveur (`env_blobs` uniquement).

## Tests

```bash
bunx vitest run
```

## Auto-hébergement (Docker)

```bash
docker compose up -d --build
```

La base SQLite est persistée dans `./data/` (volume monté sur `/data`) : sauvegarder ce dossier
suffit. Le serveur ne stocke que des blobs chiffrés.

Avant d'exposer ta propre instance, adapte les pages `src/app/cgu` et `src/app/confidentialite`
(elles décrivent l'instance officielle) et les origines de `src/lib/hosts.ts`.

Place l'instance derrière un reverse proxy qui ajoute l'adresse du client à `X-Forwarded-For`
(Caddy, nginx, Traefik). Les limites par client lisent cet en-tête depuis la droite : les proxys
en adresse privée et un nœud Cloudflare sont sautés, l'entrée suivante est le client. Ce qui est
plus à gauche vient du client et est ignoré.

`YAK_MAX_ENVIRONMENTS` fixe le nombre d'environnements stockés (50 par défaut). Instance pleine,
les environnements jamais modifiés depuis leur création, ni lus ni écrits depuis 30 jours, sont
supprimés pour faire de la place : le navigateur qui les a créés les renvoie à sa prochaine
ouverture.

## Agents (CLI et MCP)

N'importe quel agent découvre Yak via `/.well-known/agent-skills/index.json` et `/llms.txt`.
La CLI `yak.mjs` (un seul fichier, Node 20+) chiffre en local : le serveur ne voit toujours que
du chiffré.

```bash
curl -fsSL https://yak.huser.network/yak.mjs -o yak.mjs
export YAK_KEY=…              # Réglages, « Clé pour un agent »
node yak.mjs tools
node yak.mjs list_tasks '{"week":"2026-W51"}'
```

Sans `YAK_KEY` : `node yak.mjs login` (lien à ouvrir dans le navigateur où l'environnement est
ouvert, tunnel `ssh -L 47823:127.0.0.1:47823 <hôte>` depuis une machine distante) ou
`node yak.mjs login --key` (clé lue sur stdin). Config : `~/.config/yak/config.json` (0600).

Serveur MCP : `claude mcp add yak -- node /chemin/vers/yak.mjs serve`, ou pour opencode
`{ "mcp": { "yak": { "type": "local", "command": ["node", "/chemin/vers/yak.mjs", "serve"] } } }`.

Le bundle est produit par `npm run build:cli` (lancé par `prebuild`), source `src/mcp/`.

## Format de saisie du temps

Une ligne par entrée, collage multi-lignes supporté :

```
1h acme pos
2,5h globex stats
1h30 initech séance
45m umbrella
```

Durée (`1h`, `2,5h`, `1h30`, `45m`) + projet + libellé optionnel. Le jour se choisit via les chips LU→DI.

## Contribuer

Voir [CONTRIBUTING.md](CONTRIBUTING.md). Failles de sécurité : [SECURITY.md](SECURITY.md).

## Licence

MIT, voir [LICENSE](LICENSE).
