# 10 — Troubleshooting

## Erreurs de type après déplacement de fichier

Les composants de `src/renderer/components/<groupe>/` importent le moteur via
`../../../game/...` (3 niveaux). Un nouveau sous-dossier de niveau 3 casse le chemin —
ajuster le nombre de `../`. Vérifier avec `npx tsc --noEmit`.

## Fichiers `.js` / `.d.ts` compilés à côté des sources

Ne doivent pas exister : `tsconfig.json` a `noEmit: true`. Les retrouver = un tsc mal
invoqué a émis ; supprimer et repasser en `--noEmit`.

## Le port 5173 est déjà pris

Un serveur Vite d'une session précédente tourne peut-être encore
(`vite-dev.log`). Tuer le processus node concerné ou changer de port dans
`vite.config.mjs`.

## L'UI ne se met pas à jour après un clic

Signe qu'une règle a fuité dans un composant. Le flux est unidirectionnel :
clic -> action du store -> moteur -> `set({ game })` -> re-render. Si un composant
mute un état local qui devrait venir du moteur, c'est le bug.

## L'IA ne joue pas

`aiBusy` est-il vrai ? La boucle s'arrête proprement si `phase !== "playing"` ou si ce
n'est plus le tour de l'ennemi — vérifier `game.phase` et `game.active` dans le store.

## Electron : fenêtre blanche

Le main process charge l'URL du dev server ; si Vite n'est pas lancé, fenêtre vide.
Utiliser `npm start` (concurrently) plutôt que `npm run electron` seul.