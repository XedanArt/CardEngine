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