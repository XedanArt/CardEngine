/**
 * IA de test : politique gloutonne déterministe, côté « enemy ».
 *
 * Priorités : attaque de base légal > élimination favorable > déploiement
 * (carte la moins chère, premier secteur avec capacité) > progression
 * (arrière-garde → front) > passer.
 *
 * Aucune source d'aléa : l'IA est entièrement déterministe, ce qui permet
 * des simulations reproductibles (même seed = même partie).
 */

import type { GameState, GameAction, SectorIndex, Side } from "./types";
import { DEFAULT_RULES, type GameRules } from "./rules";
import { getCard } from "./cards";
import {
  canPay,
  canAct,
  canDeploy,
  allUnitsOfSide,
  legalMoves,
  attackableTargets,
  canAttackBase,
  effectiveStats,
} from "./query";

const SIDE: Side = "enemy";

/**
 * Retourne la prochaine action de l'IA, ou null si elle n'a plus rien à faire
 * (doit alors passer).
 */
export function chooseEnemyAction(state: GameState, rules: GameRules = DEFAULT_RULES): GameAction | null {
  if (state.phase === "over") return null;
  const p = state.players[SIDE];
  if (p.passed) return null;

  // 1. Attaque de base légale.
  for (const u of allUnitsOfSide(state, SIDE)) {
    if (canAct(state, u) && canAttackBase(state, u) && canPay(state, SIDE, rules.costAttack)) {
      return { type: "attack", side: SIDE, attackerUid: u.uid, targetUid: null };
    }
  }

  // 2. Éliminations favorables : cible détruite en un coup (off effectif vs défense).
  for (const u of allUnitsOfSide(state, SIDE)) {
    if (!canAct(state, u) || !canPay(state, SIDE, rules.costAttack)) continue;
    const myOff = effectiveStats(state, u, rules).off;
    const targets = attackableTargets(state, u, rules)
      .map((t) => t.targetUid)
      .filter((uid): uid is string => uid !== null)
      .map((uid) => state.units[uid])
      .filter((t) => myOff - effectiveStats(state, t, rules).def >= t.hp);
    if (targets.length > 0) {
      // Cible la plus « chère » d'abord (plus grande valeur d'élimination).
      const cardVal = (uid: string): number => {
        const c = getCard(state.units[uid].defId);
        return c.stats ? c.stats.off + c.stats.def + c.stats.mob + c.stats.tac + c.stats.hp : 0;
      };
      targets.sort((a, b) => cardVal(b.uid) - cardVal(a.uid));
      return { type: "attack", side: SIDE, attackerUid: u.uid, targetUid: targets[0].uid };
    }
  }

  // 3. Déploiement : carte unité la moins chère jouable, premier secteur disponible.
  let best: { handIndex: number; sector: SectorIndex; cost: number } | null = null;
  for (let i = 0; i < p.hand.length; i++) {
    const card = getCard(p.hand[i]);
    if (card.kind !== "unit") continue;
    if (!canPay(state, SIDE, card.cost)) continue;
    for (let s = 0; s < state.sectors.length; s++) {
      if (canDeploy(state, SIDE, i, s as SectorIndex, rules)) {
        if (!best || card.cost < best.cost) best = { handIndex: i, sector: s as SectorIndex, cost: card.cost };
        break;
      }
    }
  }
  if (best) {
    const card = getCard(p.hand[best.handIndex]);
    return { type: "deploy", side: SIDE, handIndex: best.handIndex, sector: best.sector, stance: card.stance ?? "offensive" };
  }

  // 4. Progression : arrière-garde → front (front → incursion géré par legalMoves).
  for (const u of allUnitsOfSide(state, SIDE)) {
    if (!canAct(state, u) || !canPay(state, SIDE, rules.costMove)) continue;
    const moves = legalMoves(state, u, rules);
    const to = moves.includes("front") ? "front" : moves[0];
    if (to) return { type: "move", side: SIDE, unitUid: u.uid, to };
  }

  // 5. Rien à faire : passe.
  return { type: "pass", side: SIDE };
}