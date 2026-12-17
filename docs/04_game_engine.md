# 04 — Game Engine (`src/game/`)

Le cœur du jeu. 100 % pur : des fonctions `(état) -> nouvel état`, aucune I/O.

## types.ts — données plates

- `CardDef` : définition de carte (defId, name, type `minion|spell`, cost, attack/health,
  keywords, effect, description). Les effets de sorts sont **données** (`SpellEffect`),
  pas fonctions : tout est sérialisable en JSON.
- `CardInstance` : carte en partie (uid, attaque/PV courants, `canAttack`,
  `attacksUsed`, `rushOnly`).
- `PlayerState` / `GameState` : camps, zones (deck, hand, board, graveyard), mana, tour, phase.

## cards.ts — base de cartes

- `CARD_DB` : 12 définitions (minions + sorts), mots-clés style Hearthstone :
  `charge` (attaque le tour de l'invocation), `rush` (attaque immédiatement mais sbires
  uniquement), `taunt` (obligatoire pour l'adversaire).
- `starterDeck()` : deck de départ de 20 cartes, utilisé par les deux camps.

## engine.ts — règles

| Fonction | Rôle |
|---|---|
| `createGame({ playerDeck, enemyDeck })` | nouvelle partie : pioche initiale, premier tour |
| `beginTurn(state, side)` | début de tour : mana +1 (plafonné), déblocage des attaques |
| `endTurn(state)` | passe la main (déclenche l'IA via le store) |
| `canPlayCard(state, uid)` | jouable ? (coût vs mana, cibles légales) |
| `playCard(state, uid, target?)` | joue la carte ; résout l'effet de sort |
| `canAttack(state, attackerUid, target)` | atacque légalement ? (taunt, rush, charge, 1 attaque/sbire/tour) |
| `attack(state, attackerUid, target)` | résolution du combat (dégâts mutuels, morts -> graveyard) |

Autres règles : cap de main à 10 (burn), fatigue quand le deck est vide, `phase` passe à
`gameover` avec `winner`.

## ai.ts — IA

- `aiStep(state)` : joue **une action** par appel (joue la carte la plus chère payable,
  ensuite les attaques) et retourne `{ state, done }`. Le store l'appelle en boucle avec
  un délai de 650 ms pour un effet « réflexion » lisible.
- L'IA privilégie les taunts — d'où sa solidité contre un joueur naïf en smoke test.

## Test

Smoke test du moteur : bundler avec esbuild puis node (aucun framework de test encore —
voir roadmap pour vitest).