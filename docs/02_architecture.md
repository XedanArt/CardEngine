# 02 — Architecture

## Couches

```
+--------------------------------------+
| src/game/  (moteur pur)              |
|  types.ts    données plates           |
|  rules.ts    GameRules + ENVIRONMENTS|
|  cards/      60 cartes, validateDeck |
|  state.ts    createGame, endTurn,    |
|              drawCards, checkGameEnd  |
|  engine.ts   applyAction(state, act) |
|  query.ts    légalités (canDeploy...) |
|  ai.ts       chooseEnemyAction        |
+------------------^---------------------+
                   | fonctions pures
+------------------|---------------------+
| renderer/state/game.store.ts (Zustand) |
|  - appelle applyAction, publie l'état |
|  - état d'UI : Selection, aiBusy       |
|  - boucle IA animée (650 ms/step)      |
+------------------^---------------------+
                   | useGameStore
+------------------------------------------+
| renderer/components/ (à plat)              |
|  App, TopBar, InfoSidebar, EnemyHand,     |
|  Hand, Board, UnitTile, ActionPanel        |
+------------------------------------------+
```

## Flux de données (unidirectionnel)

1. Un clic UI appelle une action du store (`selectHandCard`, `deployTo`, `attackSelected`, …)
2. L'action du store appelle le moteur (`applyAction`, `endTurn`) qui retourne un
   nouveau `GameState`
3. Le store publie le nouvel état ; React re-rend
4. Les actions légales sont calculées à l'affichage via `query.ts` (`canDeploy`, `legalMoves`, `attackableTargets`)

Aucune règle ne vit dans React : si une logique de jeu apparaît dans un composant,
elle est mal placée.

## Electron

`electron/main.mjs` (pointeur `main` du package.json) charge l'URL du dev server via
`npm start` (concurrently : vite puis electron après wait-on). L'app est donc identique
en navigateur et en desktop.