/**
 * Combat déterministe (aucun dé).
 *
 * Séquence établie 🔧 (cahier des charges §10) :
 * déclaration → cible → portée → réaction (esquive/contre) → stats effectives
 * → dégâts → éliminations → capacités déclenchées (prédation, adaptation,
 * percée).
 *
 * Dégâts = max(minAttackDamage, O_eff attaquant − D_eff défenseur),
 * + dégâts marqués si la cible est marquée, − réduction si esquive valide.
 *
 * Décisions MVP 🔧 (documentées dans docs/) :
 * - Esquive automatique pour l'unité en posture mobilité, 1/manche/unité,
 *   au coût de rules.costDodge PC payés par le défenseur.
 * - Riposte (mot-clé « contre ») : 1/manche/unité, ne consomme PAS l'action
 *   de l'attaquant (règle établie).
 * - Suivi par manche porté par l'unité elle-même (dodgeUsedTurn/counterUsedTurn,
 *   sérialisable, déterministe).
 */

import type { GameState, Side, UnitInstance } from "./types";
import type { GameRules } from "./rules";
import {
  effectiveStats,
  unitKeywords,
  hasKeyword,
  unitsAt,
  enemyOf,
} from "./query";
import { getCard } from "./cards";
import { applyDamageToUnit, applyDamageToBase, resolveEffects } from "./effects";
import { logLine } from "./state";

export interface AttackOutcome {
  damageDealt: number;
  targetKilled: boolean;
  baseDamaged: number;
}

/**
 * Exécute une attaque complète. Le contexte (état + règles) est fourni par
 * le moteur ; cette fonction mute le draft d'état.
 *
 * targetUid === null ⇒ attaque de la base adverse (depuis l'incursion,
 * depuis une manche précédente — vérifié par le moteur avant l'appel).
 */
export function performAttack(
  state: GameState,
  rules: GameRules,
  attacker: UnitInstance,
  targetUid: string | null,
): AttackOutcome {
  const outcome: AttackOutcome = { damageDealt: 0, targetKilled: false, baseDamaged: 0 };
  const attackerSide = attacker.side;
  const defenderSide = enemyOf(attackerSide);

  if (targetUid === null) {
    // --- Attaque de base -------------------------------------------------
    // La base n'a pas de Défensive naturelle (règle établie) ; protections
    // spécifiques à venir.
    const dmg = Math.max(rules.minAttackDamage, effectiveStats(state, attacker, rules).off);
    applyDamageToBase({ state, rules, side: attackerSide }, defenderSide, dmg, "attaque de base");
    outcome.baseDamaged = dmg;
    attacker.actedThisTurn = true;
    return outcome;
  }

  const defender = state.units[targetUid];
  if (!defender) throw new Error("Cible d'attaque introuvable.");
  if (defender.side !== defenderSide) throw new Error("Cible d'attaque invalide.");

  const atkStats = effectiveStats(state, attacker, rules);
  let dmg = Math.max(rules.minAttackDamage, atkStats.off - effectiveStats(state, defender, rules).def);
  if (defender.marked) dmg += rules.markedDamageBonus;

  // --- Esquive (posture mobilité) : automatique au MVP, 1/manche/unité ------
  if (canDodge(state, rules, defender)) {
    state.players[defenderSide].pc -= rules.costDodge;
    defender.dodgeUsedTurn = state.turn;
    const esquiveKw = unitKeywords(state, defender).find((k) => k.k === "esquive");
    const bonus = esquiveKw && esquiveKw.k === "esquive" ? esquiveKw.bonus : 0;
    dmg = Math.max(rules.minAttackDamage, dmg - rules.dodgeReduction - bonus);
    logLine(state, defenderSide, `${nameOf(defender)} esquive (-${rules.dodgeReduction + bonus} dégâts, ${rules.costDodge} PC).`);
  }

  outcome.damageDealt = applyDamageToUnit({ state, rules, side: attackerSide }, defender, dmg, "attaque");
  attacker.actedThisTurn = true;

  // --- Riposte (mot-clé « contre ») : si le défenseur survit ---------------
  // La riposte ne consomme pas l'action de l'attaquant (règle établie),
  // mais une seule riposte par manche et par unité.
  if (defender.hp > 0 && hasKeyword(defender, "contre") && defender.counterUsedTurn !== state.turn) {
    defender.counterUsedTurn = state.turn;
    const back = Math.max(rules.minAttackDamage, Math.floor(effectiveStats(state, defender, rules).def / 2));
    applyDamageToUnit({ state, rules, side: defenderSide }, attacker, back, "contre-attaque");
    logLine(state, defenderSide, `${nameOf(defender)} riposte (${back} dégâts).`);
  }

  // --- Éliminations -------------------------------------------------------
  if (defender.hp <= 0) {
    outcome.targetKilled = true;
    killUnit(state, rules, attacker, defender, attackerSide);
  }
  if (attacker.hp <= 0 && state.units[attacker.uid]) {
    killUnit(state, rules, defender, attacker, defenderSide);
  }

  // --- Percée (si l'attaquant a tué et survit) ------------------------------
  if (attacker.hp > 0 && state.units[attacker.uid] && outcome.targetKilled && hasKeyword(attacker, "percee")) {
    tryImmediateAdvance(state, rules, attacker);
  }

  return outcome;
}

/* ------------------------------------------------------------------ */
/* Esquive                                                                  */
/* ------------------------------------------------------------------ */

/**
 * Conditions établies 🔧 : posture mobilité, esquive non utilisée cette
 * manche, et (mouvement la manche précédente OU capacité « esquive »),
 * plus les PC du défenseur.
 */
function canDodge(state: GameState, rules: GameRules, unit: UnitInstance): boolean {
  if (unit.stance !== "mobility") return false;
  if (unit.dodgeUsedTurn === state.turn) return false;
  if (state.players[unit.side].pc < rules.costDodge) return false;
  const hasEsquive = hasKeyword(unit, "esquive");
  const movedOk = !rules.dodgeRequiresMovement || unit.movedLastTurn;
  return hasEsquive || movedOk;
}

/* ------------------------------------------------------------------ */
/* Éliminations et déclenchements                                        */
/* ------------------------------------------------------------------ */

function killUnit(
  state: GameState,
  rules: GameRules,
  killer: UnitInstance | null,
  victim: UnitInstance,
  killerSide: Side,
): void {
  delete state.units[victim.uid];
  state.players[victim.side].discard.push(victim.defId);
  logLine(state, victim.side, `${nameOf(victim)} est éliminé(e).`);

  if (!killer || !state.units[killer.uid]) return; // tueur mort ou absent : pas de déclenchement

  // Adaptation « kill » (sur l'assassin).
  for (const kw of unitKeywords(state, killer)) {
    if (kw.k === "adaptation" && kw.trigger === "kill") {
      killer.adaptations[kw.stat] = (killer.adaptations[kw.stat] ?? 0) + kw.amount;
    }
  }

  // Prédation : effet déclenché après élimination d'une cible.
  for (const kw of unitKeywords(state, killer)) {
    if (kw.k === "predation") {
      resolveEffects({ state, rules, side: killerSide, sourceUid: killer.uid }, [kw.effect]);
    }
  }
}

/**
 * Percée immédiate 🔧 : en éliminant le dernier défenseur ennemi du front du
 * secteur, l'unité avance immédiatement front → incursion (sans PC, sans
 * seconde attaque). L'unité ne peut pas attaquer la base la manche même
 * (incursionSinceTurn = manche courante, vérifié par canAttackBase).
 */
function tryImmediateAdvance(state: GameState, rules: GameRules, attacker: UnitInstance): void {
  if (attacker.position !== "front") return;
  const lastEnemyAtFront = unitsAt(state, enemyOf(attacker.side), attacker.sector, "front");
  if (lastEnemyAtFront.length > 0) return; // pas le dernier défenseur
  if (unitsAt(state, attacker.side, attacker.sector, "incursion").length >= rules.capacityIncursion) return;

  attacker.position = "incursion";
  attacker.incursionSinceTurn = state.turn; // pas d'attaque de base cette manche
  logLine(state, attacker.side, `${nameOf(attacker)} percée : avance immédiate en incursion !`);
}

/* ------------------------------------------------------------------ */
/* Utilitaires                                                           */
/* ------------------------------------------------------------------ */

function nameOf(unit: UnitInstance): string {
  return getCard(unit.defId).name;
}