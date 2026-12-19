# 04 — Moteur de jeu

Le moteur est le jeu lui-même : des **transformations pures** `GameState -> GameState`.
Il ne connaît ni React, ni le DOM, ni le réseau. Toute modification d'état passe par
`applyAction`. L'API publique est exportée par `src/game/index.ts`.

## Jeu de secteurs (moteur actuel)

Duel tactique : 5 secteurs-couloirs, Points de Commandement (PC), postures,
environnements, archétypes Mésozoïque vs Chasseurs. Le cahier des charges consolidé
vit dans [`design/01_spec_consolidee.md`](design/01_spec_consolidee.md) ; le résumé
joueur dans [`11_regles_joueur.md`](11_regles_joueur.md).

### Types de base (`types.ts`)

- `Side = "player" | "enemy"` ; `SectorIndex = 0..4`
- `Position = "rear" | "front" | "incursion"` (capacités 2 / 2 / 1 par camp)
- `Stance = "offensive" | "defensive" | "mobility" | "tactical"`
- `Archetype = "mesozoic" | "hunters"` ; `EnvId = marsh|forest|plains|rocks|ruins`
- `GameAction` : union discriminée — `mulligan`, `deploy`, `move`, `attack`,
  `stance`, `playTactic`, `playEquipment`, `playSupport`, `pass`
- `GameState` : tour, côté inaugural, phase (`command|over`), vainqueur,
  `players[side]`, `units` (par uid), secteurs, journal, RNG seedé

### Règles (`rules.ts`)

`GameRules` centralise **tous** les paramètres ajustables ( annotated 🔧 établi /
🧪 expérimental) : `baseHp: 30`, `victorySectors: 3`, `pcPerTurn: 5`, coûts d'action
(1 PC chacun), `maxHand: 8`, `startingHand: 5`, `fatigueDamage: 2`,
`captureNeeded: 2`, capacités 2/2/1, `stanceBonus: 2`, `dodgeReduction: 2`,
`minAttackDamage: 1`… `DEFAULT_RULES` est la valeur par défaut de chaque entrée
du moteur : l'équilibrage passe par les données, jamais par le code.

`ENVIRONMENTS` : les 5 environnements de secteur avec leurs interactions
(attributs/mots-clés des cartes).

### Cartes (`cards/`)

- `mesozoic.ts` + `hunters.ts` : 30 cartes chacune (60 au total), définies comme
  `CardDef` plates (id, archetype, type, stats O/D/M/T, PV, coût, mots-clés, effets).
- `index.ts` : `ALL_CARDS`, `getCard(id)`, `cardsOfArchetype`, `validateDeck`
  (1 archétype, ≤2 ex., 30 cartes, ≥18 unités, ≤12 non-unités), `STARTER_DECKS`
  (un deck de 30 par archétype).

### Cycle de partie (`state.ts`)

- `createGame({ playerArchetype? })` — init complet : bases 30 PV, 5 cartes en main,
  RNG seedé, secteurs neutres.
- `applyMulligan(state, side, indices, rules)` — remplace ≤2 cartes, une seule fois.
- `drawCards`, `logLine` — utilitaires ; fatigue : 2 dégâts base si deck vide.
- `endTurn(state, rules)` — phase Domination (`applyDomination`), vérification
  victoire, puis manche suivante : PC renouvelés, pioche, marqueurs d'activation
  réinitialisés (`movedLastTurn <- movedThisTurn`).
- `checkGameEnd` — vérifie l'élimination de base uniquement (immédiat) ; la
  victoire territoriale est évaluée en phase domination.

### Moteur d'actions (`engine.ts`)

`applyAction(state, action, rules?)` : clone structuré, dispatch selon `GameAction`,
validation via `query.ts` puis application. **Pur** : même état + même action =
même résultat (déterminisme testé dans `tests/`).

### Combat (`combat.ts`) et effets (`effects.ts`)

- `performAttack` : dégâts = O effective − D effective, minimum 1 ; la base n'a pas
  de Défensive naturelle ; attaque de base seulement depuis une incursion éligible.
- `applyDamageToUnit/Base`, `resolveEffects` : effets des cartes (dégâts, buffs,
  marquage…) via `EffectSpec` déclaratives — pas d'exception codée par carte.

### Territoire (`territory.ts`)

`applyDomination` : progression de capture (+1 par phase de domination admissible,
2 requises), blocage par unité ennemie opérationnelle au front, contestation,
transfert de propriété, détection de victoire territoriale (3 secteurs conquis
non contestés).

### Légalités (`query.ts`)

Fonctions de requête utilisées par l'UI pour n'afficher que les actions légales :
`canAct` (1 action/manche/unité), `legalMoves` (rear→front→incursion, jamais de
changement de secteur ; incursion bloquée si ennemi opérationnel au front),
`canDeploy`, `attackableTargets`, `canAttackBase`, `effectiveStats` (posture +
environnement), `unitKeywords`, `capacityFor`…

### RNG (`rng.ts`)

`nextRngState`, `random`, `randomInt`, `shuffled`, `deterministicInsert` :
fonctionnel, seed stocké dans `GameState`. Un même seed produit exactement la même
partie (test `tests/determinisme.test.ts`).

### IA (`ai.ts`)

`chooseEnemyAction(state, rules?)` : IA gloutonne côté enemy, **une action par
appel**. L'UI l'anime (650 ms/étape) et verrouille les entrées pendant ce temps.

## Tests

Vitest, environnement node, `tests/**/*.test.ts` :

- `regles.test.ts` — règles du moteur secteur (PC, postures, captures, victoire)
- `determinisme.test.ts` — même seed => même partie
- `fuzz.test.ts` — séquences d'actions aléatoires, aucun état impossible

Piège connu : `frontSinceTurn`/`incursionSinceTurn` valent 0 = « jamais » ; mettre
`state.turn = 2` avant d'injecter une unité pour tester capture/attaque de base
(voir `tests/helpers.ts`).