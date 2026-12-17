/**
 * Territoire : phase de domination (fin de chaque manche).
 *
 * Règles établies 🔧 (cahier des charges §5) :
 * - Pour conquérir un secteur, un joueur doit maintenir au moins une unité
 *   OPÉRATIONNELLE (n'ayant pas agi) sur son front pendant captureNeeded
 *   phases de domination admissibles.
 * - La contestation (les deux côtés opérationnels au front) suspend la
 *   capture sans l'annuler.
 * - Un côté sans unité opérationnelle au front voit sa progression
 *   réinitialisée (sauf maintien par une autre unité alliée → la règle
 *   « remplacement » est naturally couverte : la progression est par côté).
 * - Un secteur conquis garde son propriétaire même abandonné.
 */

import type { GameState, Side, SectorIndex } from "./types";
import type { GameRules } from "./rules";
import { unitsAt, isOperational } from "./query";
import { logLine } from "./state";

export function applyDomination(state: GameState, rules: GameRules): void {
  for (const sector of state.sectors) {
    const playerFront = unitsAt(state, "player", sector.index, "front").some(isOperational);
    const enemyFront = unitsAt(state, "enemy", sector.index, "front").some(isOperational);

    // Contestation : les deux côtés opérationnels au front.
    sector.contested = playerFront && enemyFront;
    if (sector.contested) {
      // Suspend la capture des deux côtés, sans annuler la progression.
      continue;
    }

    if (playerFront && !enemyFront) {
      sector.capture.enemy = 0; // progression inachevée du côté absent réinitialisée
      advanceCapture(state, sector.index, "player", rules);
    } else if (enemyFront && !playerFront) {
      sector.capture.player = 0;
      advanceCapture(state, sector.index, "enemy", rules);
    } else {
      // Personne au front opérationnel des deux côtés : progressions réinitialisées.
      sector.capture.player = 0;
      sector.capture.enemy = 0;
    }
  }
}

function advanceCapture(state: GameState, sector: SectorIndex, side: Side, rules: GameRules): void {
  const s = state.sectors[sector];
  if (s.owner === side) return; // déjà conquis par ce côté
  if (s.capture[side] >= rules.captureNeeded) return;
  s.capture[side] += 1;
  if (s.capture[side] >= rules.captureNeeded) {
    s.owner = side;
    s.capture[side] = rules.captureNeeded;
    logLine(state, null, `Secteur ${sector + 1} conquis par le côté ${side === "player" ? "joueur" : "adverse"}.`);
  } else {
    logLine(state, null, `Secteur ${sector + 1} : capture ${side === "player" ? "joueur" : "adverse"} ${s.capture[side]}/${rules.captureNeeded}.`);
  }
}