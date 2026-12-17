# 08 — Roadmap

## Fait

- [x] Moteur pur : tours, mana, jeu de cartes, combat, taunt/rush/charge, fatigue, game over
- [x] IA basique (une action par appel, boucle animée 650 ms)
- [x] UI complète : sidebars, mains, board, journal, indicateur de tour, game over
- [x] 12 cartes + deck starter 20
- [x] Doc structurée (cette collection)

## Prochaines étapes courtes

- [ ] Test visuel par l'utilisateur du rendu en navigateur
- [ ] Ciblage visuel des sorts (curseur, hover highlight, Échap pour annuler)
- [ ] Animations Framer Motion (cartes qui glissent, dégâts, mort)
- [ ] Tests vitest sur le moteur (le smoke test actuel -> suite propre)
- [ ] Plus de cartes / sorts variés (soin, buff, AoE…)

## Moyen terme

- [ ] Écran de build de deck
- [ ] IA améliorée (évaluation de positions, priorisation)
- [ ] Sons + effets visuels
- [ ] Empaquetage Electron (electron-builder)
- [ ] Persistance locale (SQLite/Prisma en réserve) : progression, decks

## Long terme

- [ ] Multijoueur en ligne (le moteur pur est prêt : état JSON, actions sérialisables)
- [ ] Export des decks/règles vers d'autres plateformes (JSON)