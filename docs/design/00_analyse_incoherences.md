# 00 — Analyse du cahier des charges : incohérences, ambiguïtés, abus

> Phase 1 du plan de développement. Chaque point est marqué :
> **[RÉSOLU]** = proposition par défaut retenue dans la spec consolidée (modifiable par le joueur/designer),
> **[EXPERIMENTAL]** = paramètre à ajuster après simulation,
> **[À VALIDER]** = décision de design qui engage le feel du jeu, à confirmer.

## 1. Ambiguïté « secteurs » vs « positions »

Le cahier dit d'une part « les déplacements **entre secteurs** sont interdits par défaut »
et d'autre part décrit une progression arrière-garde → front → incursion.

**Résolution [RÉSOLU]** — deux notions distinctes :
- **Secteur** = le couloir (5 au total). Une unité n'en change jamais.
- **Position** = l'endroit dans le couloir (arrière-garde / front / incursion).
  Le déplacement de position est la mécanique de progression (1 PC + action de commande).

C'est cohérent une fois les termes séparés. Aucune mécanique à changer, seulement le vocabulaire.

## 2. Portée d'attaque par défaut — NON DÉFINIE dans le cahier

Le cahier dit « la position détermine les cibles accessibles » mais ne donne jamais la matrice.
C'est **le trou de règles le plus important** : sans ça, pas de moteur.

Proposition **[À VALIDER]** — matrice minimale, lisible, qui fait vivre Percée et front :

| Attaquant ↓ / Cible → | Rear ami | Front ennemi (même secteur) | Incursion ennemie | Base ennemie |
|---|---|---|---|---|
| **Rear garde (soi)** | — | — | — | — |
| **Front (soi)** | — | ✅ | ❌ | ❌ |
| **Incursion (soi)** | ❌ | ❌ | — | ✅ (si présente depuis ≥ 1 manche) |

Conséquences volontaires :
- L'arrière-garde est une zone sûre (pas de sniping du déploiement).
- Le front est LA zone de combat. Contester le front = neutraliser la sortie vers l'incursion.
- L'incursion n'a qu'un seul métier : menacer la base. Elle est vulnerable par nature
  (elle sits devant la base adverse…). En pratique elle ne naît que si le front ennemi est
  nettoyé ou contesté-suspendu, donc rarement attaquable — c'est la récompense de la Percée.
- Des capacités/mots-clés peuvent étendre la portée (ex. « Frappe en profondeur : incursion peut
  cibler le front ennemi »). Les exceptions restent explicites, comme voulu par le cahier.

**Question ouverte** : une incursion peut-elle aussi attaquer le front ennemi (pour harceler) ?
Par défaut : NON (ci-dessus). À trancher par simulation.

## 3. Combat unidirectionnel — pas de riposte automatique

Le cahier impose : dégâts = O_effectif(attaquant) − D_effectif(défenseur), min 1, et « les ripostes
ne sont pas automatiques ». Donc défendre = encaisser. L'attaque est structurellement privilégiée.

**Analyse** : ce n'est pas une erreur, c'est un choix (le jeu punit l'attaque mal placée via les
postures défensives, le terrain, la Percée adverse). Mais ça crée un biais agressif :
attaquer 2 unités dans le même front est toujours mieux que defending.

**Proposition [EXPERIMENTAL]** : garder le mode « riposte = 0 » comme défaut du moteur, mais
exposer un paramètre global `riposteMode: "none" | "half"` (le défenseur inflige
`floor(D_effectif / 2)` en retour, min 0). À comparer en simulation (phase 7).
Le moteur doit supporter les deux sans changer de structure.

## 4. « Progression territoriale nécessaire » pour attaquer la base — ambigu

Le cahier §2 dit « interdit d'attaquer une base sans progression territoriale nécessaire »,
le §4 précise « occuper l'incursion depuis une manche précédente ».

**Résolution [RÉSOLU]** : la condition unique = une unité alliée en incursion du secteur,
arrivée lors d'une manche précédente. **Posséder le secteur conquis n'est PAS requis.**
Raison : si conquête + incursion étaient toutes deux requises, la victoire par élimination
devirait quasi inaccessible (il faut 2 phases de domination non contestées PUIS l'incursion).
Le contrôle territorial reste utile via la victoire territoriale et les futurs effets de secteur.

## 5. Capture : « la progression peut être conservée » — flou

**Résolution [RÉSOLU]** — règle déterministe, évaluée en phase de Domination :

```
Pour chaque secteur, pour chaque joueur :
  j'ai ≥ 1 unité opérationnelle sur MON front ET aucune unité opérationnelle ennemie sur le front :
      progression += 1 (max 2)
  j'ai 0 unité opérationnelle sur mon front :
      progression = 0 (réinitialisation)
  front contesté (une unité des deux camps) :
      progression inchangée (suspendue, pas annulée)
  progression atteint 2 ET secteur non contesté à la fin de la domination :
      secteur CONQUIS (transfert immédiat de propriété)
```

- « La manche d'arrivée sur le front ne compte pas » découle automatiquement : l'unité qui
  vient d'arriver n'était pas sur le front pendant la phase de commande précédente… en fait
  si, elle y est. **Décision [À VALIDER]** : la première phase de domination où l'unité est
  sur le front compte-t-elle ? Le cahier dit non. Pour respecter ça : ignorer la progression
  si l'unité y est depuis cette même manche (flag `arrivedThisTurn`). OK, tenable.
- Remplacement d'unité sans abandon total : la règle « 0 unité sur le front = reset » gère déjà
  le cas proprement. Pas de règle spéciale à ajouter.

## 6. TACTIQUE (T) : risque de stats morte

Si rien d'autre n'utilise T, c'est un dump stat. Le cahier l'anticipe (« les capacités
concernées précisent leur utilisation »).

**Règle de design [RÉSOLU]** : tout capacité qui référence T doit l'utiliser comme
modificateur numérique réel (déégâts, portée, coût réduit…). Objectif de collection :
≥ 1 effet par carte Chasseur qui scale sur T, et les capacités « meute » Méso font scaler
le nombre d'unités compat sur T ou O. Aucune carte T ne doit exister « pour le thème ».

## 7. Posture Mobilité / esquive : conditions trop liées entre elles

Condition du cahier : (a) déplacée la manche précédente OU capacité dédiée, (b) réaction dispo,
(c) payer 1 PC. Trois conditions pour −2 dégâts, une fois par manche.

**Résolution [RÉSOLU]** : garder les trois conditions mais les rendre mécaniquement simples :
- flag `movedLastTurn` (booléen par unité, remis à false en préparation),
- flag `evasionUsedThisTurn` (1/manche/unité),
- paiement PC au moment de la déclaration de défense (fenêtre de réaction).
Aucune nouvelle stats : la valeur M entre en jeu via les capacités qui améliorent l'esquive.

## 8. Blocage / deadlocks — vérification

- **Phase de commande** : termine quand les deux joueurs passent. Chaque action coûte des PC
  (source finie, non stockable) et chaque unité a 1 action/manche → termination garantie. ✅
- **Boucles d'effets** : les déclenchements vont dans une file d'attente (queue) résolue
  ordonnée et bornée par le nombre d'effets présents. Un effet ne peut pas se re-déclencher
  à l'infini dans la même résolution (marqueur `resolved` par instance d'effet). ✅
- **Deadlock territorial** : deux joueurs qui se contestent mutuellement 3 secteurs ne
  peuvent pas compte 3 secteurs « conquis non contestés » → la victoire territoriale exige
  3 secteurs CONQUIS **et non contestés** simultanément. Si les deux camps contestent
  partout, personne ne gagne par territoire : les incursions tranchent. Pas de blocage. ✅
- **Fatigue** (deck vide, 2 dégâts) : garantit une fin de partie même en cas de turtle
  mutuel. ✅ [EXPERIMENTAL] valeur 2 à confirmer.

## 9. Avantage du premier joueur

Le cahier fait alterner le premier joueur à chaque manche — c'est la bonne mitigation.
Reste un avantage structurel au tour 1 (il déploie puis l'adversaire réagit).
**[EXPERIMENTAL]** : compensation type « la carte piochée en plus » du premier joueur
(5 cartes pour lui, 4 + mulligan libre pour l'autre) ? Par défaut : NON, on garde le cahier
et on mesure en simulation.

## 10. Équipements / soutiens : règles d'attachement manquantes

Le cahier définit les catégories mais pas leur mécanique d'usage.

**Résolution [RÉSOLU]** :
- **Équipement** : jouer la carte = attacher à une unité alliée compatible dans le même
  secteur (coût PC indiqué sur la carte). N'occupe PAS l'action de commande de l'unité.
  1 équipement actif max par unité. Perdu si l'unité meurt. Pas de transfert par défaut.
- **Soutien** : jouer la carte = effet persistant sur le secteur choisi. 1 soutien actif max
  par secteur (le nouveau remplace l'ancien ? → **NON**, la carte est refusée si le soutien
  est déjà présent ; plus simple à lire). Persiste jusqu'à destruction par effet de carte.

## 11. Réactions : catalogue à borner pour le MVP

Le cahier parle de réactions sans les lister. **Proposition [RÉSOLU]** — 3 types seulement :
1. **Esquive** (posture Mobilité) — voir §7.
2. **Contre-attaque** (mot-clé d'unité) — inflige O_effectif/2 (arrondi inf) à l'attaquant
   létral, une fois par manche, coût PC indiqué.
3. **Couverture** (équipement/soutien) — réduit de X les dégâts d'une alliée dans le secteur.

Tout autre « effet réactif » = une capacité de carte avec fenêtre explicite. Pas de système open-ended.

## 12. Collection : 100 → 60 cartes (demande du joueur)

Le cahier vise 100 différentes (50/archétype). Le joueur demande ~30/archétype.

**Résolution [RÉSOLU]** : collection initiale = **60 cartes différentes (30/archétype)**.
Répartition proposée par archétype : **20 unités, 4 équipements, 4 événements tactiques,
2 soutiens**. Compat avec les contraintes de deck (≥18 unités, ≤12 non-unités, ≤2 exemplaires) :
18 unités sur 20 différentes dispo = faisable, le deck reste diversifié.
Le moteur ne doit RIEN supposer sur le nombre de cartes : tout vient des données.

## 13. Environnements : fixes ou aléatoires ?

**Résolution [RÉSOLU]** : mapping fixe secteur→environnement (Marécage, Forêt, Plaine,
Rocaille, Ruines) pour le MVP — déterministe, lisible, équilibrable. Variation aléatoire
par partie = [EXPERIMENTAL] plus tard (un simple `environmentLayout` seedé).

## 14. Points sains confirmés (rien à changer)

- Deux conditions de victoire qui se contre-pèsent bien : le turtle mutuel est puni par
  la contestation (un secteur conquis mais contesté ne compte pas) et par la fatigue.
- 5 secteurs / victoire à 3 : bon ratio (pas 5/5 qui serait trop dur, pas 3/5 qui serait mou).
- PC non stockables + 1 action/unité/manche : le rythme est verrouillé, pas d'inflation.
- Combat sans dé, tout est déterministe : parfait pour la simulation d'équilibrage.
- Postures comme engagement (changer coûte action + PC) : bonne friction décisionnelle.

## 15. Verdict global

Le cahier des charges est **solide et jouable**. Aucune contradiction bloquante : les seuls
vrais trous (portée d'attaque, règles d'attachement, conditions de capture) ont des solutions
naturelles proposées ci-dessus. Les [À VALIDER] à trancher par le designer :

1. Matrice de portée par défaut (§2) — surtout : incursion ↔ front ennemi ?
2. Riposte automatique oui/non en mode par défaut (§3).
3. Compensation du premier joueur au tour 1 (§9) — par défaut non.

Le reste peut avancer sans eux : le moteur exposera ces points comme paramètres.