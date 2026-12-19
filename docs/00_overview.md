# 00 — Overview

## CardEngine

CardEngine est un jeu de cartes à confrontation duo dans le style de Hearthstone / Magic,
traité pour l'instant comme du solo contre une IA. Le jeu fonctionne dans un navigateur
(Vite + React) et sera encapsulé dans Electron pour une app desktop.

## Objectif

Moteur de jeu 100 % pur (aucune dépendance à l'UI), testable et rejouable, avec une
interface inspirée des jeux de cartes commerciaux : deux camps, une main par joueur,
un board central partagé.

## Règle d'or

Le moteur (`src/game/`) ne connaît ni React, ni le DOM, ni le réseau : ce sont des
transformations pures `GameState -> GameState`. L'UI affiche, l'UI clique, le store
(Zustand) fait le pont.

## Reboot de conception (17-19.12.2026) — moteur secteur implémenté

Un nouveau cahier des charges (jeu de secteurs tactiques : 5 couloirs, PC, postures,
environments, archétypes Mésozoïque vs Chasseurs) a redéfini le jeu. Le moteur secteur est
implémenté et testé (26 tests Vitest verts), l'UI a été refondue en table de duel
symétrique. La conception consolidée vit dans [`design/`](design/) :

| Fichier | Contenu |
|---|---|
| `design/00_analyse_incoherences.md` | Analyse du cahier des charges : trous de règles, abus, résolutions |
| `design/01_spec_consolidee.md` | Spécification fonctionnelle consolidée (règles établies vs expérimentales) |
| `design/02_architecture_technique.md` | Architecture technique du reboot (moteur pur, données, UI) |
| `design/03_balancing.md` | Paramètres expérimentaux et plan de simulation |

Les docs `01`–`10` décrivent l'itération actuelle (moteur de secteurs).

## État actuel

- Moteur secteur complet : 5 secteurs, PC, postures, captures, environments, fatigue,
  mulligan, RNG seedé — 100 % pur et déterministe
- Collection : 60 cartes (30 par archétype), deck de départ = 30 cartes par archétype
- Tests : 26 Vitest (règles, déterminisme, fuzz) — verts
- IA gloutonne (une action par appel)
- UI : table de duel symétrique (miroir haut/bas), board plein écran, cartes de main
  avec description visible, unités d'une même case côte à côte
- À venir : mulligan exposé à l'UI, mécanique `couverture` (Chasseurs), équilibrage
  par simulation (PHASE 7), extension de collection, multijoueur, Electron build

## Navigation de la doc

| Fichier | Contenu |
|---|---|
| `01_stack.md` | Stack technique et justifications |
| `02_architecture.md` | Couches et flux de données |
| `03_tree.md` | Arborescence des fichiers |
| `04_game_engine.md` | Moteur : types, règles, IA |
| `05_state_management.md` | Store Zustand et interactions UI |
| `06_ui.md` | Composants d'interface |
| `07_dev_commands.md` | Commandes dev / build |
| `08_roadmap.md` | Prochaines étapes |
| `09_decisions.md` | ADR courts |
| `10_troubleshooting.md` | Dépannage |
| `11_regles_joueur.md` | Règles du jeu, guide joueur casual |
| `changelogs/` | Journal par date |