# 05 — State Management

## `renderer/state/game.store.ts` (Zustand)

Le store est un **pont** : il ne contient aucune règle, il appelle le moteur et publie le
nouvel `GameState`. Il porte aussi l'état d'UI :

| Champ | Rôle |
|---|---|
| `game` | dernier `GameState` publié |
| `selectedHandUid` | carte de main sélectionnée (sort ciblé en attente) |
| `selectedAttackerUid` | sbire allié sélectionné comme attaquant |
| `aiBusy` | tour de l'IA en cours -> UI verrouillée |

## Actions

- `newGame()` — repart de `createGame` + `starterDeck()` pour les deux camps
- `clickHandCard(uid)` — sbire jouable / sort non ciblé : joué immédiatement ;
  sort ciblé : sélectionné, en attente de cible
- `clickOwnMinion(uid)` — sélectionne l'attaquant
- `clickEnemyMinion(uid)` / `clickEnemyHero()` — cible : si un attaquant est sélectionné
  -> `attack` (si légal via `canAttack`), sinon cible du sort en attente
- `endPlayerTurn()` — fin du tour joueur, puis `runAiLoop()`

## Boucle IA

`runAiLoop()` : un `aiStep` toutes les `AI_STEP_DELAY_MS` (650 ms) tant que
`aiBusy` et que c'est le tour de l'ennemi ; s'arrête proprement sur `done` ou game over.

## Convention

Si une décision de jeu doit être prise (peut-on attaquer ? qui est ciblable ?), elle est
déléguée au moteur (`canAttack`, `canPlayCard`). L'UI ne fait que refléter la légalité.