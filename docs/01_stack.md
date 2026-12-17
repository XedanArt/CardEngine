# 01 — Stack

## Versions installées (package.json)

| Outil | Version | Rôle |
|---|---|---|
| TypeScript | 6.0.3 | Langage : moteur, règles, IA, types |
| React / React DOM | 19.2 | Interface : cartes, board, sidebars |
| Vite | 8.0.11 | Dev server (root = `src/renderer`, port 5173) |
| Zustand | 5.0.13 | État du jeu et sélection UI |
| Tailwind CSS | 4.2.4 | Style (via @tailwindcss/postcss) |
| Electron | 41.5.0 | Conteneur desktop (`npm start`) |
| concurrently / wait-on | latest | Orchestration dev (Vite puis Electron) |

En réserve (non utilisés pour l'instant) : Prisma 7 + SQLite (progression, decks, stats),
Framer Motion (animations), PixiJS/Konva (rendu 2D avancé si besoin).

## Justification

- **Moteur pur en TypeScript** : les règles sont testables sans navigateur et
  sérialisables (JSON) — un futur export Unity ou un backend de multijoueur re-use `src/game/` tel quel.
- **Zustand plutôt que Redux/Context** : minimal, pas de boilerplate, parfait pour le
  pattern « le store appelle le moteur puis publie le nouvel état ».
- **Tailwind v4** : style rapide sans fichiers CSS à maintenir ; le thème sombre du jeu
  vit dans les classes des composants.
- **Vite root = `src/renderer`** : `index.html` et les imports relatifs sont simples ;
  le moteur est importé via `../../game/...`.

## Pièges connus

- Les composants dans `src/renderer/components/<groupe>/` importent le moteur via
  `../../../game/...` (3 niveaux), pas `../../` — attention si nouveau dossier de niveau 3.
- `tsconfig.json` a `noEmit: true` : le typage se fait via `npx tsc --noEmit`, jamais
  de `.js` compilé à côté des `.ts` (junk supprimé le 2026-12-17).