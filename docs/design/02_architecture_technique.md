# 02 — Architecture technique

> Stack conservée : Vite + React 19 + TypeScript + Zustand + Tailwind v4 (+ Electron plus tard).
> Principe directeur : **le moteur est une bibliothèque pure ; l'UI n'est qu'un viewer d'état.**

## 1. Séparation des couches

```
src/game/          MOTEUR — zéro import React/DOM/I-O, 100 % déterministe
  types.ts         Types purs (voir §2)
  rng.ts           PRNG seedé (mulberry32) — seule source d'aléa (shuffles)
  cards/           DONNÉES — une carte = un objet sérialisable
    types.ts       CardDef, keywords, tags (tagsEnvironnement, roles…)
    mesozoic.ts    Collection Mésozoïque
    hunters.ts      Collection Chasseurs
    index.ts       agrégation + helpers de deck-building (validation des contraintes)
  state.ts         Fabriques d'état (createGame, decks, mulligan)
  query.ts         Sélecteurs purs : cibles légales, positions, effective stats
  combat.ts        Résolution d'attaque, éliminations, Percée
  territory.ts     Progression de capture, Domination, victoire territoriale
  effects.ts       File d'effets/déclencheurs, ordre de résolution déterministe
  engine.ts        applyAction(state, action) -> { state, events } ; phases de manche
  ai.ts            Politique de jeu déterministe (score d'actions, tie-break par seed)
  rules.json|ts    PARAMÈRES D'ÉQUILIBRAGE (PV base, main max, fatigue, riposteMode…)

src/renderer/      UI — ne mutating JAMAIS l'état de jeu directement
  state/
    game.store.ts  Store Zustand : détient GameState + ActionLog, appelle le moteur
  components/
    layout/        AppLayout, SidebarLeft, SidebarRight, TopHand, BottomHand
    sectors/       SectorLane (couloir), ZoneRow (rear/front/incursion), SectorBadge
    cards/         CardView, CardDetail (sidebar droite), HandCard
    hud/           PCDisplay, VictoryTracker, GameLog, PhaseIndicator
```

## 2. Modèle de données (cœur)

```ts
type Position = "rear" | "front" | "incursion"
type Stance = "offensive" | "defensive" | "mobility" | "tactical"
type Side = "player" | "enemy"

type UnitInstance = {
  uid: string
  defId: string
  side: Side
  sector: 0 | 1 | 2 | 3 | 4
  position: Position
  hp: number
  stance: Stance
  // marqueurs runtime (reset en préparation)
  actedThisTurn: boolean
  movedLastTurn: boolean
  evasionUsed: boolean
  reactionUsed: boolean
  arrivedTurn: number        // manche d'arrivée (règles d'attente)
  frontSinceTurn?: number    // pour TERRITORIALITÉ
  equipmentUid?: string      // 1 équipement actif max
  marked?: string            // MARQUAGE (uid de la source)
}

type SectorState = {
  index: number
  environment: EnvId                      // mapping fixe au MVP
  owner?: Side                             // secteur CONQUIS
  capture: { player: number; enemy: number } // 0..2
  support?: { side: Side; cardUid: string }  // 1 soutien actif max
}

type PlayerState = {
  side: Side
  baseHp: number
  pc: number
  deck: string[]        // defIds
  hand: string[]
  discard: string[]
  passed: boolean
}

type GameState = {
  seed: number
  turn: number                     // n° de manche
  inaugural: Side                  // alterne à chaque manche
  active: Side                     // dont c'est le tour de commande
  phase: "prep" | "command" | "resolution" | "domination" | "over"
  players: Record<Side, PlayerState>
  sectors: SectorState[5]
  units: Record<string, UnitInstance>
  log: GameEvent[]                 // historique complet (replay)
  winner?: Side | "draw"
}

type GameAction =                 // UNION fermée — toute modification passe par ici
  | { type: "deploy";   cardUid: string; sector: number }
  | { type: "move";     unitUid: string; to: Position }
  | { type: "attack";   attackerUid: string; targetUid?: string; targetBase?: Side }
  | { type: "stance";    unitUid: string; stance: Stance }
  | { type: "ability";   unitUid: string; abilityId: string; target?: ... }
  | { type: "playCard";  cardUid: string; target?: ... }   // tactique/équipement/soutien
  | { type: "pass" }
  | { type: "mulligan";  cardUids: string[] }
```

## 3. Invariants du moteur (détection d'états impossibles)

Vérifiés en debug (`assertInvariants` appelé après chaque `applyAction` en dev) :
- capacité par position respectée (2/2/1 par camp) ;
- PC ≥ 0 après chaque action ; aucune action si `active` ≠ camp ou phase ≠ command ;
- une unité n'agit qu'une fois/manche hors réactions ;
- capture ∈ [0,2] ; owner défini ⇔ secteur conquis ;
- `winner` défini ⇔ phase = "over" (figé ensuite).

## 4. Déterminisme et rejouabilité

- Aucun `Date`, `Math.random`, `crypto` dans `src/game/`. Seed unique en entrée
  (état initial + seed = déroulement identique).
- `applyAction` est un reducer pur ; l'historique `log` permet le **replay**
  (rejouer les actions depuis l'état initial) et la **save** (JSON de GameState).
- L'IA joue via les mêmes `GameAction` — aucune voie d'accès privilégiée.

## 5. Effets et déclencheurs

Les capacités sont des **données**, pas des fonctions :

```ts
type Ability =
  | { keyword: "predation"; trigger: "onKill"; effect: EffectSpec }
  | { keyword: "pack"; trigger: "sectorCount"; min: number; stat: StatId; bonus: number }
  | { keyword: "marking"; trigger: "onAttack"; effect: EffectSpec }
  | ...
```

`effects.ts` maintient une file : résolution ordonnée (ordre d'initiative fixe :
camp inaugural puis second, puis déclencheurs par uid trié). Les effets récursifs
sont bornés par un marqueur `resolved` par résolution.

## 6. UI (React + Zustand)

- Le store Zustand ne contient **qu'une référence à `GameState`** ; chaque action
  utilisateur → `engine.applyAction` → nouvel état immuable → re-render.
- Board central : 5 `SectorLane` verticaux ; chaque lane empile les rangées
  (base ennemie → rear ennemi → front ennemi → **front partagé** → front joueur →
  rear joueur → base joueur). Les mains : containers top/bottom.
- Sidebar gauche : pioche (count), défausse, conditions de victoire, log.
  Sidebar droite : détail de la carte/unité sélectionnée, PC, postures légales.
- Les actions légales sont calculées par `query.ts` (mêmes fonctions utilisées
  par l'IA et par l'UI — une seule source de vérité).
- Tailwind v4 : états visuels par classe (agit/blessée/incursion/contested) via
  des utilitaires dérivés de l'état, pas de CSS implicite.

## 7. Tests

- **Vitest** sur `src/game` uniquement (pas de DOM) :
  - unitaires : combat, capture, PC, portée, Percée ;
  - invariants : fuzz d'actions légales aléatoires seedées → jamais d'état impossible ;
  - simulation : N parties IA-vs-IA seedées → stats d'équilibrage (durée, type de
    victoire, efficacité des postures) → sortie JSON vers `docs/design/03_balancing.md`.
- Le moteur doit tourner sous Node sans navigateur : c'est le critère de « pur ».

## 8. Migration depuis l'existant

L'actuel `src/game/` (moteur type Hearthstone : minions/taunt/charge) est remplacé :
les concepts sont incompatibles (pas de secteurs, pas de PC, pas de postures).
Conserver l'ossature (fichiers purs, types sérialisables) mais rebooter le contenu.
`src/renderer/game/` actuel → restructuré en `components/` par groupe comme ci-dessus.
Aucune nouvelle dépendance technologique : Vitest est déjà justifié par la strategy
de tests ; Framer Motion plus tard (animations) si validé.