# 09 — Decisions (ADR courts)

Format : une décision par section — contexte, décision, conséquences.
Pour les nouvelles décisions, ajouter une section en haut, avec la date.

## 2026-12-19 — UI table de duel symétrique (miroir haut/bas)
- **Contexte** : le layout initial (sidebars latérales, main joueur au milieu) rendait le
  duel peu lisible ; l'utilisateur voulait une table de jeu « vers le milieu » : main
  adverse en haut, board adverse, secteurs au centre, puis le miroir inversé du camp du
  joueur et sa main tout en bas.
- **Décisions** :
  - `App.tsx` : grille symétrique `TopBar` + (InfoSidebar joueur | colonne centrale | InfoSidebar ennemie) ;
    colonne centrale = EnemyHand en haut, Board plein écran au centre, ActionPanel, main joueur en bas.
  - Board plein écran (toute la hauteur restante), cases épaisses ; cartes de main `h-32 w-52`
    avec description de la carte affichée directement (plus besoin de bulle).
  - Unités d'une même case affichées côte à côte (flex row) plutôt qu'empilées.
  - Doc règles joueur casual ajoutée (`11_regles_joueur.md`).
- **Conséquence** : tout l'espace vertical est occupé par le duel ; lisibilité accrue sans
  interaction supplémentaire ; les docs techniques (00/02/03/04/05/06/10) réalignées sur le réel.

## 2026-12-18 — MVP moteur secteur : décisions d'implémentation
- **Contexte** : le cahier des charges (5 secteurs, PC, postures, captures) laisse des ambiguïtés;
  le moteur doit avancer sans bloquer le design.
- **Décisions** :
  - Esquive (posture Mobilité) : automatique, 1/manche/unité, payée en PC par le défenseur;
    riposte (« contre ») : 1/manche/unité, ne consomme PAS l'action de l'attaquant.
  - Pas d'alternance stricte en phase de commandement (le joueur actif joue, l'IA répond après passage).
  - Portée d'attaque MVP : même secteur, toutes positions; attaque de base si incursion éligible.
  - Défausse automatique des cartes excédentaires quand la main pleine (8) dépassée; pas de choix joueur en MVP.
  - `checkGameEnd` ne vérifie que l'élimination; la victoire territoriale est évaluée en phase domination (`endTurn`).
  - `couverture` (mot-clé Chasseurs) non implémenté en MVP; mulligan supporté par le moteur, pas exposé dans l'UI.
  - Piège de test : `frontSinceTurn`/`incursionSinceTurn` valent 0 = « jamais »; mettre `state.turn = 2`
    avant d'injecter une unité pour tester capture/attaque de base.
- **Conséquence** : le jeu est testable et rejouable (RNG seedé, `applyAction` pur, `structuredClone`);
  ajuster ces décisions en PHASE 7 (équilibrage) si les parties montrent des blocages.

## 2026-12-18 — Tests Vitest + fuzz
- **Contexte** : le smoke test esbuild ne suffit plus; le moteur secteur a des invariants fins (PC, PV, positions).
- **Décision** : Vitest (`tests/**/*.test.ts`, env node) avec config dédiée à la racine (`vitest.config.ts`)
  car `vite.config.mjs` fixe root=`src/renderer`. Fuzz test : 8 seeds × 250 actions vérifiant les invariants.
- **Conséquence** : `npm test` = garde-fou avant chaque commit; helpers `fresh()`/`injectUnit()` dans `tests/helpers.ts`.

## 2026-12-17 — UI en numbered docs (reprise du format HubStore)
- **Contexte** : docs disparates (`project_infos.txt`, `stack_infos.txt`, `tree.txt` vide).
- **Décision** : collection numérotée `00_…` à `10_…` + `changelogs/`, comme HubStore.
- **Conséquence** : les anciens .txt sont supprimés (contenu absorbé) ; garder la doc
  à jour à chaque feature.

## 2026-12-17 — Moteur 100 % pur dans `src/game/`
- **Contexte** : risque de mélanger règles et React (état introuvable, non testable).
- **Décision** : `src/game/` sans aucune dépendance React/DOM ; transformations pures
  `GameState -> GameState` ; le store Zustand fait le pont.
- **Conséquence** : moteur testable/rejouable/exportable (JSON) ; toute règle dans un
  composant est un bug de placement.

## 2026-12-17 — Effets de sorts en données, pas en fonctions
- **Contexte** : besoin de sérialiser l'état (multijoueur, replays, exports).
- **Décision** : `SpellEffect` décrit l'effet en données ; `engine.ts` interprète.
- **Conséquence** : nouvelles cartes = nouvelles entrées dans `CARD_DB`, pas de code UI.

## 2026-12-17 — Stack retenue
- **Contexte** : projet à ses prémices, tout rebootable.
- **Décision** : Vite 8 + React 19 + TS 6 + Zustand 5 + Tailwind v4 + Electron 41.
- **Conséquence** : détail dans `01_stack.md`.

## 2026-12-17 — IA : une action par appel
- **Contexte** : un tour d'IA instantané est illisible.
- **Décision** : `aiStep` joue une action par appel, le store fait une boucle 650 ms.
- **Conséquence** : lecture naturelle du tour adverse ; `aiBusy` verrouille l'UI.