# 01 — Spécification fonctionnelle consolidée

> Version 0.1 — intègre le cahier des charges initial + les résolutions de
> [00_analyse_incoherences.md](00_analyse_incoherences.md).
> Marqueurs : 🔧 = règle établie (verrouillée sauf décision explicite),
> 🧪 = paramètre expérimental (ajustable sans toucher au moteur).

## 1. Objectif du jeu

Duel tactique au tour par tour entre deux camps : **MÉSOZOÏQUE** vs **CHASSEURS**.
La victoire dépend du positionnement, de l'anticipation, de la gestion des PC,
de la maîtrise territoriale et des postures — pas de la seule puissance des cartes.
Univers SF original : créatures préhistoriques du Mésozoïque vs technologies
militaires futuristes (identité 100 % originale).

## 2. Condition de victoire 🔧

Base de **30 PV** 🧪 par camp. Deux conditions :

- **Victoire territoriale** : contrôler simultanément **≥ 3 secteurs CONQUIS et non
  contestés** à la fin d'une phase de Domination.
- **Victoire par élimination** : PV de la base adverse à 0. Attaquer une base exige
  une unité en **incursion** dans le secteur, arrivée depuis **≥ 1 manche**.
- Double KO simultanée ou double victoire territoriale simultanée → **partie nulle**.

## 3. Terrain 🔧

5 secteurs (couloirs). Chaque couloir, par camp :

| Position | Capacité | Rôle |
|---|---|---|
| Arrière-garde | 2/joueur | Zone sûre de déploiement (inattaquable par défaut) |
| Front | 2/joueur | Zone de combat ; conditionne la capture |
| Incursion | 1/joueur | Menace la base adverse ; née du front nettoyé |

- Une unité appartient toujours à un secteur précis (jamais de changement de secteur,
  sauf capacité explicite).
- Environnement fixe par secteur 🧪 : Marécage (+2 D unités adaptées, −2 M non adaptées
  lourdes), Forêt dense (+2 M petites créatures, +1 T éclaireurs), Plaine ouverte
  (+2 O grands prédateurs et tireurs), Roche (+2 D robustes/fortifiées),
  Ruines techno (+2 T unités technologiques). Les bonus dépendent d'**attributs/tags**
  de carte, pas de la faction. Effets appliqués aux unités sur le **front** du secteur
  ; certaines cartes peuvent les étendre à d'autres positions du même secteur.

## 4. Progression des unités 🔧

- Manche 1 : déploiement en arrière-garde (pas d'autre action cette manche).
- Déplacement rear → front : 1 PC + action de commande.
- Une unité arrivée au front doit y passer **une manche complète** avant front → incursion.
- Une unité ennemie opérationnelle sur le front **bloque** la sortie standard vers l'incursion.
- Incursion → attaque de base possible à une **activation ultérieure** (pas la même manche).
- Une unité ne reçoit normalement **qu'une action de commande par manche**
  (déployer compte comme activation). Les réactions sont l'exception (1/unité/manche).

## 5. Conquête territoriale 🔧

Par secteur et par joueur, une progression de capture 0→2 🧪 :

- **+1** à la Domination si : ≥ 1 unité opérationnelle sur mon front ET aucune unité
  opérationnelle ennemie sur le front ET l'unité n'est pas arrivée cette manche.
- **Suspendu** (pas de progression, pas de reset) si front contesté.
- **Reset à 0** si 0 unité opérationnelle sur mon front.
- **2/2 et non contesté** → secteur CONQUIS, transfert immédiat de propriété.
- Un secteur conquis garde son propriétaire même abandonné ; le récupérer exige une
  nouvelle conquête complète (progression repart de 0).
- Un secteur conquis mais contesté **ne compte pas** pour la victoire territoriale.

## 6. Déroulement d'une manche 🔧

1. **Préparation** (les deux camps, simultanément et dans l'ordre) :
   +5 PC (non stockables), pioche 1 carte, réactivation des unités
   (flag `actedThisTurn` ← false, `evasionUsed` ← false, `movedLastTurn` ← valeur
   précédente), effets de début de manche, défausse des cartes > 8 en main 🧪.
2. **Commande** : actions **alternées** entre camps ; chaque action paie des PC ;
   un joueur qui passe définitivement pour la manche ; fin quand les deux ont passé.
   Le camp inaugural alterne à chaque manche.
3. **Résolution** : file d'effets ordonnée — effets de fin de manche, états temporaires,
   dégâts différés, éliminations (PV ≤ 0 → retrait immédiat).
4. **Domination** : progressions de capture, applications de conquête, marquage des
   contestations, vérification des conditions de victoire.

## 7. Points de Commandement (PC) 🔧

5 PC/manche, renouvelés, non conservés. Coûts :

| Action | Coût |
|---|---|
| Déployer une unité | 1–3 (imprimé sur la carte) |
| Déplacer une unité | 1 |
| Attaquer | 1 |
| Changer de posture | 1 (+ action de commande de l'unité) |
| Capacité spéciale | 1–3 (imprimé) |
| Carte tactique | coût imprimé |
| Réaction défensive | coût imprimé |
| Esquive (posture Mobilité) | 1 |

Le PC ne permet jamais de contourner une restriction temporelle
(arrivée au front, manche d'attente en incursion, etc.).

## 8. Statistiques des unités 🔧

O (Offensive) · D (Défensive) · M (Mobilité) · T (Tactique) : échelle 0–10 🧪.
PV : indépendants de l'échelle. Les dégâts persistent entre les manches.
PV ≤ 0 → élimination immédiate, carte en défausse.
**Règle de design** : toute capacité citant T doit l'utiliser numériquement
(pas de stats décoratives).

## 9. Postures 🔧

4 postures universelles, choisies au déploiement, changement = 1 PC + action de commande :

| Posture | Effet |
|---|---|
| Offensive | +2 O effectif |
| Défensive | +2 D effectif |
| Mobilité | esquive possible : −2 dégâts si (déplacée la manche précédente OU capacité dédiée) ET réaction dispo ET 1 PC payé. 1/manche/unité |
| Tactique | +2 T effectif (utilisé uniquement par les capacités qui citent T) |

## 10. Combat 🔧

Déterministe, aucun dé. Séquence : déclaration attaquant → cible → vérification portée →
déclaration éventuelle de réaction → calcul → dégâts → éliminations → déclencheurs.

```
Dégâts = O_effectif(attaquant) − D_effectif(défenseur) − protections éventuelles
Minimum 1 dégât sauf immunité explicitement définie.
```

O/D effectifs = stats + posture + environnement + buffs, calculés au moment de l'impact.
Attaque de base : puissance O effective de l'unité, la base n'a pas de D naturelle 🧪.
Riposte : **non automatique par défaut** 🔧 ; `riposteMode: "none" | "half"` est un
paramètre global 🧪 (half = le défenseur inflige floor(D_eff/2) en retour).

**Portée par défaut** (résolution [À VALIDER] de l'analyse §2) :
front ↔ front ennemi (même secteur) ; incursion → base ennemie uniquement ;
arrière-garde inattaquable. Les capacités peuvent étendre la portée.

## 11. Percée 🔧

- **Standard** : éliminer le dernier défenseur bloquant ouvre le passage ; l'avancée
  se fait lors d'une activation ultérieure (déplacement normal, 1 PC).
- **Percée (mot-clé)** : éliminer le dernier défenseur permet d'avancer immédiatement
  d'une position, sans PC, sans seconde attaque, sous réserve de place.
- Capacité éventuelle «_charge/percée renforcée» : attaque supplémentaire — à n'accorder
  qu'à des coûts élevés.

## 12. Archétypes 🔧

**MÉSOZOÏQUE** — puissance biologique, meute, territorialité, instinct, adaptation :
- PRÉDATION : déclenché après élimination d'une cible par l'unité.
- MEUTE : bonus quand ≥ N unités compat dans le même secteur (front).
- TERRITORIALITÉ : bonus croissant si l'unité maintient une position plusieurs manches.
- INSTINCT : effets puissants sous condition de comportement (ex. seule unité du secteur).
- ADAPTATION : buffs conditionnels aux événements de partie.

**CHASSEURS** — mobilité, technologie, coordination, précision :
- SYNCHRONISATION : bonus quand une unité alliée coopère (même secteur).
- MARQUAGE : une cible marquée devient vulnérable à effets/capacités données.
- RECONNAISSANCE : information (pioche ciblée, révélation de main — borné).
- COUVERTURE : protection d'une unité alliée (réaction type).
- ÉQUIPEMENT : modification de stats/capacités d'un chasseur.

Aucune faction systématiquement supérieure ; les avantages viennent des synergies.

## 13. Types de carte et decks 🔧

Catégories : UNITÉS, ÉQUIPEMENTS (1 actif max/unité), ÉVÉNEMENTS TACTIQUES
(résolus, vaquent à la défausse), SOUTIENS (persistants, 1 actif max/secteur).

Collection initiale : **60 cartes différentes (30/archétype)** 🧪 —
20 unités, 4 équipements, 4 événements, 2 soutiens par archétype.
Deck : **30 cartes**, 1 archétype principal, ≤ 2 exemplaires (1 pour les uniques),
≥ 18 unités, ≤ 12 non-unités.

## 14. Pioche et main 🔧

Main de départ : 5. Mulligan : jusqu'à 2 cartes, une seule fois, avant la manche 1
(remplies mélangées au deck puis remplacées). Pioche 1/manche.
Main maximale : 8 🧪 — défausse en fin de préparation.
Deck vide : 2 dégâts sur sa base par pioche manquée 🧪. Défausse visible, pas de reshuffle.

## 15. Équilibrage — voir [03_balancing.md](03_balancing.md)

Tous les nombres sont des données, jamais du code dur. Objectifs : aucune faction
systématiquement avantagée, les deux victoires viables, aucune posture universellement
optimale, toute unité faible utile, toute unité puissante contre-balancée.