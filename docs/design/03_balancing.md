# 03 — Balancing : paramètres expérimentaux et plan de tests

> Tout ce qui est ici est une DONNÉE (`src/game/rules.ts`), jamais du code de règle.
> Les valeurs ci-dessous sont des points de départ, pas des vérités.

## 1. Paramètres globaux 🧪

| Paramètre | Valeur initiale | Justification | À surveiller en simulation |
|---|---|---|---|
| PV de base | 30 | standard du genre | durée de partie cible 6–10 manches |
| PC par manche | 5 | limite ~3–4 actions/manche | inflation ou gaspillage systématique |
| Main maximale | 8 | évite le hand-lock infini | fréquence de défausse en fin de prep |
| Dégâts de fatigue | 2 | punition douce du deck vide |/manche après épuisement |
| Main de départ | 5 | + mulligan ≤ 2 | |
| Riposte par défaut | none | choix du cahier | tester `half` : agressivité des résultats |
| Bonus de posture | ±2 | ~20–30 % d'une stats 6–10 | aucune posture jamais-paire |
| Bonus environnement | ±2 / +1 T | idem | |
| Progression capture max | 2 | 2 phases non contestées pour conquer | vitesse de victoire territoriale |
| Secteurs pour victoire territoriale | 3/5 | | |
| Avantage 1er joueur | aucun | alterner l'inaugural | mesurer winrate par camp inaugural |

## 2. Courbe de stats des unités (échelle 0–10)

Grille de coût proposée (à valiter par simulation) :

| Coût déploiement | PV | Somme O+D+M+T | Rôle attendu |
|---|---|---|---|
| 1 PC | 4–6 | 10–14 | chair à canon, meute, esquive |
| 2 PC | 7–10 | 16–22 | ligne de front, contrôle |
| 3 PC | 11–16 | 24–30 | payoff, Percée, boss de secteur |

Règles d'or :
- Une stats à 8+ impose un défaut clair (coût élevé, condition d'instinct,
  vulnérabilité au marquage, inaptitude dans un environnement…).
- T n'apparaît que sur des cartes dont la capacité le consomme réellement.
- Chaque archétype a au moins : 2 tanks, 3 DPS, 2 mobilité/esquive, 2 support,
  1 payoff 3 PC, + variantes environnementales.

## 3. Boucle d'équilibrage (Phase 7 du plan)

1. Harness de simulation : N=1000 parties IA-vs-IA, seeds fixes, decks archétypes A/B.
2. Métriques : durée (manches), % victoire territoriale vs élimination, winrate par
   archétype et par camp inaugural, utilisation des postures, taux de blocage (>20 manches),
   diversité des cartes jouées (cartes jamais jouées = suspects).
3. Sortie : tableau Markdown régénéré dans ce dossier, diff vs version précédente.
4. Itération : on ne change qu'un paramètre par lot de 1000 parties.

## 4. Anti-abus identifiés à instrumenter

| Stratégie supposée | Mécanisme de punition existant | Instrumentation |
|---|---|---|
| Turtle total des deux camps | contestation (secteur conquis non compté) + fatigue | % parties > 15 manches |
| Rush incursion spam | front bloqué par unité ennemie ; incursion inattaquable seulement si front nettoyé | taux d'incursion survivante en manche 6+ |
| Posture Défensive mur | minimum 1 dégât ; Percée ; attaque de base sans D | winrate des decks full-def |
| Marquage chain-lock (Chasseurs) | 1 réaction/manche/unité ; esquive | fréquence de cibles lock > 2 manches |
| Meute stack (Méso) | front limité à 2/joueur/secteur | winrate Méso en decks 3+ unités meute |