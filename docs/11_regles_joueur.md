# 11 — Règles du jeu (guide du joueur)

> Ce document explique les règles telles qu'elles fonctionnent aujourd'hui dans le jeu.
> Pas besoin de connaître le code : c'est le guide à lire pour jouer une partie.

---

## L'objectif

Tu affrontes un adversaire (l'IA) dans un duel tactique. Chaque camp possède une **base de 30 points de vie**.

Tu gagnez la partie de **deux façons** :

1. **Élimination** : tu réduis la base adverse à 0 point de vie.
2. **Territoriale** : tu contrôles **3 des 5 secteurs** du champ de bataille en même temps.

Attention : un secteur que tu possèdes mais qui est **contesté** (l'ennemi a une unité opérationnelle sur son front) ne compte PAS pour la victoire territoriale.

---

## Le champ de bataille

Le terrain est composé de **5 secteurs**, chacun avec son environnement propre :

| Secteur | Environnement | Bonus principal |
|---|---|---|
| 1 | Marécage | Défensive renforcée pour les créatures adaptées |
| 2 | Forêt dense | Mobilité pour les petites créatures |
| 3 | Plaine ouverte | Offensive pour les prédateurs et tireurs |
| 4 | Zone rocheuse | Défensive pour les unités robustes |
| 5 | Ruines technologiques | Tactique pour les unités technologiques |

Chaque secteur est un **couloir** avec trois positions, de ta base vers la base adverse :

```
TON BASE ── [ arrière-garde ] ── [ FRONT ] ── [ incursion ] ── BASE ADVERSE
             (2 unités max)     (2 unités max)   (1 unité max)
```

- **Arrière-garde** : l'endroit sûr pour déployer tes unités (max 2 par secteur).
- **Front** : la ligne de mire. C'est là que se jouent les captures et les gros combats.
- **Incursion** : une seule unité à la fois. C'est la seule position qui permet d'attaquer directement la base adverse.

Chaque camp a **sa propre** arrière-garde, front et incursion par secteur. Les deux camps se font face dans le même couloir.

---

## La manche

Une manche = un cycle complet pour les deux joueurs. Elle se déroule en 4 temps :

1. **Préparation** : chacun récupère ses Points de Commandement et pioche 1 carte.
2. **Commandement** : chacun joue ses actions (déployer, déplacer, attaquer…).
3. **Résolution** : effets de fin de manche, éliminations.
4. **Domination** : les secteurs avancent vers la capture, la victoire territoriale est vérifiée.

Le joueur qui ouvre la manche alterne d'une manche à l'autre.

---

## Les Points de Commandement (PC)

Chaque joueur dispose de **5 PC par manche**. Ils ne se accumulent pas d'une manche à l'autre : utilise-les ou perds-les.

| Action | Coût |
|---|---|
| Déployer une unité | 1 à 3 PC (selon la carte) |
| Déplacer une unité | 1 PC |
| Attaquer | 1 PC |
| Changer de posture | 1 PC |
| Jouer une carte tactique | coût indiqué sur la carte |

**Une unité ne peut recevoir qu'une seule action de commandement par manche** (attaquer OU bouger, pas les deux). Les unités fraîchement déployées ne peuvent pas agir du tout pendant la manche de leur déploiement.

Quand tu n'as plus rien à faire (ou plus de PC), tu passes : l'adversaire utilise alors tes PC restants.

---

## Les unités : caractéristiques

Chaque unité possède 4 caractéristiques (échelle 0 à 10) et des points de vie :

| Sigle | Nom | À quoi ça sert |
|---|---|---|
| **O** | Offensive | Puissance de tes attaques |
| **D** | Défensive | Dégâts réduits quand l'unité est attaquée |
| **M** | Mobilité | Esquives et manœuvres |
| **T** | Tactique | Capacités spéciales et interactions |
| **PV** | Points de vie | À 0 PV, l'unité est éliminée |

Une unité blessée **reste blessée** entre les manches : les dégâts ne se soignent pas d'eux-mêmes.

---

## Les postures

À chaque manche, une unité peut changer de posture (1 PC). Il en existe 4 :

- **Offensive** : +2 Offensive effective.
- **Défensive** : +2 Défensive effective.
- **Mobilité** : permet l'**esquive** (voir plus bas).
- **Tactique** : +2 Tactique effective.

### L'esquive

Une unité en posture Mobilité peut esquiver si elle est attaquée, en payant 1 PC.
Conditions : avoir bougé la manche précédente (ou posséder une capacité qui l'autorise) et ne pas avoir déjà esquivé cette manche.

Une esquive réussie **réduit les dégâts de 2**. La Mobilité ne remplace donc pas la Défensive : c'est une protection conditionnelle, pas une armure permanente.

---

## Le combat

Le combat est **entièrement déterministe** : pas de dé, pas de hasard.

**Dégâts = Offensive effective de l'attaquant − Défensive effective du défenseur** (avec un minimum de 1 dégât).

- L'attaque d'une unité contre une autre unité se fait dans le **même secteur** (toutes positions confondues).
- Pour attaquer **directement la base adverse**, il faut une unité en **incursion**, et elle doit y être arrivée depuis une manche complète (pas la manche de son arrivée).
- Les bonus de posture s'appliquent avant le calcul final.

---

## Progression d'une unité : le calendrier type

C'est le cœur du jeu : les unités avancent physiquement le long du couloir.

| Manche | Ce qui peut se passer |
|---|---|
| 1 | Déploiement en arrière-garde (l'unité ne peut pas agir) |
| 2 | L'unité peut avancer vers le front |
| 3 | Stabilisation au front (elle y « vieillit » d'une manche) |
| 4 | Échappée possible vers l'incursion — **si le front est libre d'ennemis opérationnels** |
| 5 | Première attaque possible contre la base adverse |

Points clés :

- Une **unité ennemie opérationnelle au front bloque la sortie** vers l'incursion. Pour percer, il faut d'abord neutraliser ou éloigner cette unité.
- Le passage arrière-garde → front → incursion est le seul déplacement autorisé : **on ne change jamais de secteur**.
- Une unité en incursion peut battre en retraite vers le front si la capacité le permet.

---

## Conquérir un secteur

Pour qu'un secteur passe définitivement à ton compte :

1. Tu dois y maintenir **au moins une unité opérationnelle sur ton front** (une unité qui n'a pas agi cette manche = opérationnelle).
2. Cette condition doit être tenue pendant **2 phases de domination consécutives** (la manche d'arrivée au front ne compte pas).
3. Une unité ennemie opérationnelle sur le front à la fin de la manche **bloque la progression**.

Une fois le secteur conquis, il reste à ton propriétaire **même si tu quittes le secteur**. Pour le reprendre à l'ennemi, il faut refaire une conquête complète depuis zéro.

---

## La main et le deck

- Départ : **5 cartes** en main.
- **Mulligan** : avant la première manche, tu peux remplacer jusqu'à 2 cartes (remplies mélangées dans le deck).
- Tu pioches **1 carte par manche**.
- **Main maximale : 8 cartes.** Au-delà, les cartes excédentaires sont défaussées.
- **Deck épuisé** : quand tu dois piocher et que ton deck est vide, ta base subit **2 dégâts** par pioche tentée. Plus la partie traîne, plus chaque pioche fait mal.
- Les cartes utilisées ou détruites vont dans une **défausse visible** (elle ne revient pas dans le deck).

---

## Construction de deck

- Un deck fait **30 cartes**, d'**un seul archétype**.
- Maximum **2 exemplaires** d'une même carte (1 seule pour les cartes uniques).
- Minimum **18 cartes Unité**, maximum 12 non-Unité.

---

## Les deux archétypes

### 🦖 Mésozoïque
Créatures préhistoriques : puissance brute, prédation, meute et contrôle territorial.
Leurs forces : gros stats offensifs, Percée, synergies entre espèces qui se trouvent dans le même secteur.

### 🤖 Chasseurs
Combattants futuristes : technologie, coordination et précision.
Leurs forces : mobilité, marquage de cibles vulnérables, équipement et soutien tactique.

Aucun des deux n'est « meilleur » : les créatures gagnent par la puissance et les synergies, les chasseurs par la mobilité et la coordination.

---

## Astuces pour bien jouer

1. **Ne déploie pas tout d'un coup.** Une unité déployée ne peut pas agir le jour même : prévois deux manches à l'avance.
2. **Garde une unité opérationnelle au front** si tu veux capturer : une unité qui a agi n'est pas « opérationnelle ».
3. **Bloque le front adverse** avec une unité opérationnelle pour empêcher toute incursion chez toi.
4. **La posture Mobilité n'est gratuite qu'en apparence** : il faut payer 1 PC par esquive, et il faut avoir bougé la manche d'avant.
5. **Vise les deux victoires en même temps** : pousser sur un secteur tout en faisant pression sur une base affaiblie force l'adversaire à choisir.

---

*Pour les règles détaillées côté conception (cahier des charges consolidé, équilibrage, décisions), voir [`design/`](design/).*