# 02 — Architecture

## Couches

```
+--------------------------------------+
| src/game/  (moteur pur)              |
|  types.ts   données plates            |
|  cards.ts   CARD_DB + starterDeck()   |
|  engine.ts  createGame, beginTurn,    |
|             endTurn, canPlayCard,      |
|             playCard, canAttack, attack|
|  ai.ts      aiStep -> UNE action      |
+------------------^---------------------+
                   | fonctions pures
+------------------|---------------------+
| renderer/state/game.store.ts (Zustand) |
|  - appelle le moteur, publie l'état    |
|  - état d'UI : selectedHandUid,        |
|    selectedAttackerUid, aiBusy          |
|  - boucle IA animée (650 ms/step)      |
+------------------^---------------------+
                   | useGameStore
+------------------|---------------------+
| renderer/components/                    |
|  layout/  Layout, Sidebar, Board, Header|
|  cards/   Card, Hand, Minion             |
|  game/    GameLog, TurnIndicator         |
|  ui/      Button, Panel                  |
+------------------------------------------+
```

## Flux de données (unidirectionnel)

1. Un clic UI appelle une action du store (`clickHandCard`, `clickEnemyMinion`, …)
2. L'action du store appelle le moteur (`playCard`, `attack`, `endTurn`) qui retourne un
   nouveau `GameState`
3. Le store publie le nouvel état ; React re-rend
4. Les cibles légales sont calculées à l'affichage via `canPlayCard` / `canAttack`

Aucune règle ne vit dans React : si une logique de jeu apparaît dans un composant,
elle est mal placée.

## Electron

`electron/main.mjs` (pointeur `main` du package.json) charge l'URL du dev server via
`npm start` (concurrently : vite puis electron après wait-on). L'app est donc identique
en navigateur et en desktop.