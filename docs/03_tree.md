# 03 — Tree

```
CardEngine/
├─ docs/                        documentation (cette doc)
│  └─ changelogs/               journal par date (DD.MM.YYYY.md)
├─ electron/main.mjs            fenêtre Electron desktop
├─ src/
│  ├─ assets/                   images (hero.png, …)
│  ├─ game/                     MOTEUR PUR — aucune dépendance UI
│  │  ├─ types.ts               CardDef, CardInstance, PlayerState, GameState, …
│  │  ├─ cards.ts               CARD_DB (12 cartes) + starterDeck() (20 cartes)
│  │  ├─ engine.ts              règles : tours, mana, jeu, combat, fatigue
│  │  └─ ai.ts                  aiStep(state) -> { state, done }
│  └─ renderer/
│     ├─ index.html             entrée Vite
│     ├─ index.css              @import "tailwindcss"
│     ├─ main.tsx               bootstrap React
│     ├─ App.tsx                monte Layout
│     ├─ state/game.store.ts    pont Zustand <-> moteur
│     └─ components/
│        ├─ layout/             Layout, Sidebar, Board, Header
│        ├─ cards/              Card, Hand, Minion
│        ├─ game/               GameLog, TurnIndicator
│        └─ ui/                 Button, Panel
├─ tsconfig.json                strict, noEmit
├─ vite.config.mjs              root = src/renderer, port 5173
└─ package.json                 scripts : dev, electron, start
```

Règles de placement :
- Toute règle de jeu va dans `src/game/`, jamais dans `components/` ni le store.
- Les composants importent le moteur via `../../../game/...` (ils sont à 3 niveaux).