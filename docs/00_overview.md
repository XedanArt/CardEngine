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

## ⚠️ Reboot de conception en cours (17.12.2026)

Un nouveau cahier des charges (jeu de secteurs tactiques : 5 couloirs, PC, postures,
environments, archétypes Mésozoïque vs Chasseurs) redéfinit le jeu. La conception consolidée
vit dans [`design/`](design/) :

| Fichier | Contenu |
|---|---|
| `design/00_analyse_incoherences.md` | Analyse du cahier des charges : trous de règles, abus, résolutions |
| `design/01_spec_consolidee.md` | Spécification fonctionnelle consolidée (règles établies vs expérimentales) |
| `design/02_architecture_technique.md` | Architecture technique du reboot (moteur pur, données, UI) |
| `design/03_balancing.md` | Paramètres expérimentaux et plan de simulation |

Les docs `01`–`10` décrivent l'ancienne itération (moteur type Hearthstone) ; elles seront
mises à jour au fil du reboot du moteur.

## État actuel

- Moteur complet : tours, mana, jeu de cartes, combat, taunt/rush/charge, fatigue, game over
- IA basique (une action par appel)
- UI complète : sidebar gauche/droite (camp, mana, deck, cimetière), main haut/bas,
  board central, journal, indicateur de tour
- 12 définitions de cartes + deck de départ de 20 cartes
- À venir : ciblage visuel des sorts, animations (Framer Motion), tests vitest,
  multijoueur, Electron build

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
| `changelogs/` | Journal par date |