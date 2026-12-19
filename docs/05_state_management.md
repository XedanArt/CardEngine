# 05 — State Management

## `renderer/state/game.store.ts` (Zustand)

Le store est un **pont** : il ne contient aucune règle, il appelle le moteur
(`applyAction`, `endTurn`, `chooseEnemyAction`) et publie le nouvel `GameState`.
Il porte aussi l'état d'UI :

| Champ | Rôle |
|---|---|
| `game` | dernier `GameState` publié |
| `selection` | sélection courante (union `Selection`) |
| `aiBusy` | tour de l'IA en cours -> UI verrouillée |
| `archetype` | archétype choisi pour la nouvelle partie |

### `Selection` (union)

Ce que le joueur manipule actuellement, encodé par type :

| Variante | Signification |
|---|---|
| `{ kind: "none" }` | rien de sélectionné |
| carte de main | carte en attente (déploiement, tactique, équipement, soutien) |
| unité alliée | unité sélectionnée pour déplacement / attaque / posture |
| unité ennemie | cible potentielle (attaque ou tactique) |

## Actions du store

- `setArchetype(a)` — choisit l'archétype du deck de départ
- `newGame()` — repart de `createGame` + deck de départ pour les deux camps
- `selectHandCard(uid)` — sélectionne une carte de main (déploiement ou non-unité)
- `clickOwnUnit(uid)` — sélectionne une unité alliée
- `clickEnemyUnit(uid)` — cible : si une unité alliée est sélectionnée et l'attaque
  est légale (`query.ts`), l'attaque est jouée, sinon la cible est mémorisée pour
  les effets ciblés
- `setDeployStance(stance)` — posture choisie pour le déploiement en attente
- `deployTo(sector, position)` — déploie la carte de main sélectionnée
- `moveSelected(sector, position)` — déplacement de l'unité sélectionnée si légal
  (`legalMoves`)
- `attackSelected()` — attaque de l'unité sélectionnée (cible : unité ou base)
- `changeStance(stance)` — change la posture de l'unité sélectionnée
- `playSelectedTactic()` / `playSelectedSupport()` — joue la carte non-unité en attente
- `passTurn()` — passe le tour du joueur, puis `runAiLoop()`
- `clearSelection()` — annule la sélection courante

### `tryAct(action)`

Enveloppe unique : construit la `GameAction`, l'applique via le moteur, publie
l'état. Toute mutation de jeu passe par là.

## Boucle IA

`runAiLoop()` : un `aiStep` (appel à `chooseEnemyAction`) toutes les
`AI_STEP_DELAY_MS` (650 ms) tant que `aiBusy` et que c'est le tour de l'ennemi ;
s'arrête proprement sur `phase === "over"` ou si l'état change de phase.

## Convention

Si une décision de jeu doit être prise (peut-on attaquer ? où déplacer ? qui est
ciblable ?), elle est déléguée au moteur (`query.ts`, `engine.ts`). L'UI ne fait que
refléter la légalité.