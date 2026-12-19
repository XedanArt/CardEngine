# 03 — Arborescence

```
CardEngine/
├── docs/
│   ├── 00_overview.md … 11_regles_joueur.md   # collection numérotée (format HubStore)
│   ├── design/                # cahier des charges consolidé du jeu de secteurs
│   │   ├── 00_analyse_incoherences.md
│   │   ├── 01_spec_consolidee.md
│   │   ├── 02_architecture_technique.md
│   │   └── 03_balancing.md
│   └── changelogs/            # journal par date (DD.MM.YYYY.md)
├── tests/
│   ├── regles.test.ts         # règles du moteur secteur
│   ├── determinisme.test.ts    # même seed => même partie
│   ├── fuzz.test.ts           # actions aléatoires, pas d'état impossible
│   └── helpers.ts
├── vitest.config.ts           # include tests/**/*.test.ts, environnement node
├── src/
│   ├── game/                  # MOTEUR PUR — aucune dépendance UI/DOM
│   │   ├── types.ts           # données plates : Side, Position, Stance,
│   │   │                      #   CardDef, UnitInstance, GameState, GameAction…
│   │   ├── rules.ts           # GameRules (tous les paramètres 🔧/🧪) + ENVIRONMENTS
│   │   ├── cards/             # données des cartes, un fichier par archétype
│   │   │   ├── mesozoic.ts
│   │   │   ├── hunters.ts
│   │   │   └── index.ts       # ALL_CARDS, getCard, validateDeck, STARTER_DECKS
│   │   ├── state.ts           # createGame, applyMulligan, drawCards, endTurn,
│   │   │                      #   checkGameEnd, logLine
│   │   ├── engine.ts          # applyAction(state, action) -> nouveau state (pur)
│   │   ├── combat.ts          # performAttack : résolution déterministe
│   │   ├── effects.ts         # applyDamageToUnit/Base, resolveEffects
│   │   ├── territory.ts       # applyDomination : capture, contestation, victoire
│   │   ├── query.ts           # légalités : canDeploy, legalMoves, canAct,
│   │   │                      #   attackableTargets, effectiveStats…
│   │   ├── rng.ts             # RNG seedé fonctionnel (tests, simulations)
│   │   ├── ai.ts              # chooseEnemyAction : IA gloutonne (1 action/appel)
│   │   └── index.ts           # API publique du moteur
│   ├── renderer/              # UI React (root Vite)
│   │   ├── App.tsx            # table de duel symétrique (miroir haut/bas)
│   │   ├── main.tsx
│   │   ├── index.css          # Tailwind v4
│   │   ├── index.html
│   │   ├── state/
│   │   │   └── game.store.ts  # pont Zustand <-> moteur (aucune règle ici)
│   │   └── components/        # composants à plat (pas de sous-dossiers)
│   │       ├── TopBar.tsx         # titre, sélecteur d'archétype, nouvelle partie
│   │       ├── InfoSidebar.tsx    # panneau joueur/ennemi : base PV, PC, deck,
│   │       │                      #   défausse, main, secteurs du camp
│   │       ├── EnemyHand.tsx      # main adverse (dos de cartes)
│   │       ├── Hand.tsx           # main du joueur (cartes larges, description visible)
│   │       ├── Board.tsx          # zones SectorHeader/ZoneRow : arrière-garde,
│   │       │                      #   front, incursion — unités d'une même case
│   │       │                      #   alignées côte à côte (flex-1)
│   │       ├── UnitTile.tsx       # tuile d'unité : stats, PV, posture, états
│   │       └── ActionPanel.tsx    # actions contextuelles (déplacer, attaquer,
│   │                               #   posture, tactique, soutien, passer)
│   └── assets/
├── electron/                  # enveloppe Electron
├── vite.config.ts             # root src/renderer, port 5173
└── tsconfig.json              # noEmit: true
```

## Règles de chemin d'import

- Les composants `src/renderer/components/*.tsx` (à plat) importent le moteur via
  `"../../game"` (2 niveaux). Les fichiers de `src/renderer/state/` aussi.
- Le moteur ne doit jamais importer depuis `src/renderer/`.