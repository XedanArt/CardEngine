# 09 — Decisions (ADR courts)

Format : une décision par section — contexte, décision, conséquences.
Pour les nouvelles décisions, ajouter une section en haut, avec la date.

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