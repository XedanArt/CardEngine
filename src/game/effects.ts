/**
 * Résolution des effets déclaratifs (EffectSpec).
 *
 * Tout passe par ici : aucun cas particulier codé par carte.
 * Les mots-clés (Prédation, Adaptation) produisent des EffectSpec
 * standards résolus par ce module.
 *
 * Sens des scopes :
 * - "enemy" / "ally" : une unité cible (targetUid) ou auto-ciblage.
 * - "enemyAll" / "allyAll" : toutes les unités du camp concerné.
 * - "self" : pour un mot-clé d'unité (prédation), l'unité source ;
 *   pour une tactique, l'unité alliée ciblée (ou auto-ciblage).
 */

import type { GameState, Side, StatId, UnitInstance, EffectSpec, EffectScope } from "./types";
import type { GameRules } from "./rules";
import { getCard } from "./cards";
import { allUnitsOfSide, effectiveStats, unitKeywords, enemyOf } from "./query";
import { drawCards } from "./state";

export interface EffectContext {
  state: GameState;
  rules: GameRules;
  /** Côté à l'origine de l'effet (pour les scopes alliés et healBase). */
  side: Side;
  /** UID de l'unité source (mots-clés d'unité : prédation, adaptation...). */
  sourceUid?: string;
  /** UID d'une unité cible précisée par le joueur. */
  targetUid?: string;
}

/* ------------------------------------------------------------------ */
/* Dégâts                                                                */
/* ------------------------------------------------------------------ */

/**
 * Applique des dégâts à une unité (déclenche Adaptation "wounded").
 * Retourne les dégâts réellement appliqués.
 */
export function applyDamageToUnit(
  ctx: EffectContext,
  target: UnitInstance,
  amount: number,
  reason: string,
): number {
  const { state, rules } = ctx;
  // Adaptation "wounded" : amélioration persistante à chaque blessure.
  const kws = unitKeywords(state, target);
  for (const kw of kws) {
    if (kw.k === "adaptation" && kw.trigger === "wounded") {
      target.adaptations[kw.stat] = (target.adaptations[kw.stat] ?? 0) + kw.amount;
    }
  }
  const dmg = Math.max(0, amount);
  target.hp -= dmg;
  if (dmg > 0) {
    logLine(state, target.side, `${nameOf(target)} subit ${dmg} dégâts (${reason}).`);
  }
  return dmg;
}

/**
 * Inflige des dégâts à la base d'un côté. Retourne les dégâts appliqués.
 * (La vérification de victoire est faite par le moteur après résolution.)
 */
export function applyDamageToBase(ctx: EffectContext, targetSide: Side, amount: number, reason: string): number {
  const dmg = Math.max(0, amount);
  ctx.state.players[targetSide].baseHp -= dmg;
  if (dmg > 0) {
    logLine(ctx.state, targetSide, `Base ${targetSide === "player" ? "joueur" : "adverse"} : -${dmg} PV (${reason}).`);
  }
  return dmg;
}

/* ------------------------------------------------------------------ */
/* Résolution d'effets                                                   */
/* ------------------------------------------------------------------ */

export function resolveEffects(ctx: EffectContext, specs: readonly EffectSpec[]): void {
  for (const spec of specs) resolveEffect(ctx, spec);
}

function resolveEffect(ctx: EffectContext, spec: EffectSpec): void {
  const { state, side } = ctx;
  switch (spec.kind) {
    case "damage": {
      if (spec.target === "base") {
        const baseSide: Side = spec.scope === "enemy" || spec.scope === "enemyAll" ? enemyOf(side) : side;
        applyDamageToBase(ctx, baseSide, spec.amount, "effet de carte");
      } else {
        for (const unit of selectUnits(ctx, spec.scope, spec.amount, undefined)) {
          applyDamageToUnit(ctx, unit, spec.amount, "effet de carte");
        }
      }
      break;
    }
    case "buff": {
      for (const unit of selectUnits(ctx, spec.scope, spec.amount, spec.stat)) {
        unit.statMods[spec.stat] = (unit.statMods[spec.stat] ?? 0) + spec.amount;
        logLine(state, unit.side, `${nameOf(unit)} gagne +${spec.amount} ${statName(spec.stat)} (effet).`);
      }
      break;
    }
    case "draw": {
      drawCards(state, side, spec.n);
      logLine(state, side, `Pioche ${spec.n} carte(s) (effet).`);
      break;
    }
    case "healBase": {
      const p = state.players[side];
      const before = p.baseHp;
      p.baseHp = Math.min(ctx.rules.baseHp, p.baseHp + spec.amount);
      const healed = p.baseHp - before;
      if (healed > 0) logLine(state, side, `Base : +${healed} PV (effet).`);
      break;
    }
  }
}

/**
 * Sélection d'unités selon le scope.
 * - enemy / ally : unité cible si targetUid fourni, sinon auto-ciblage
 *   (dégâts → PV les plus bas ; buff → stat la plus haute).
 * - enemyAll / allyAll : toutes les unités du camp.
 * - self : dépend du contexte (source pour un mot-clé d'unité ;
 *   cible alliée/auto pour une tactique).
 */
function selectUnits(ctx: EffectContext, scope: EffectScope, amount: number, stat?: StatId): UnitInstance[] {
  const { state, side, targetUid, sourceUid } = ctx;
  switch (scope) {
    case "enemyAll":
      return allUnitsOfSide(state, enemyOf(side));
    case "allyAll":
      return allUnitsOfSide(state, side);
    case "enemy":
      return selectSingle(ctx, enemyOf(side), targetUid, amount, stat);
    case "ally":
      return selectSingle(ctx, side, targetUid, amount, stat);
    case "self": {
      // Mot-clé d'unité (prédation/adaptation) : l'unité source.
      if (sourceUid) {
        const u = state.units[sourceUid];
        if (!u) throw new Error("Effet 'self' : unité source introuvable.");
        return [u];
      }
      // Tactique : cible alliée précisée ou auto-ciblage.
      return selectSingle(ctx, side, targetUid, amount, stat);
    }
  }
}

function selectSingle(ctx: EffectContext, side: Side, targetUid: string | undefined, amount: number, stat: StatId | undefined): UnitInstance[] {
  const { state, rules } = ctx;
  if (targetUid !== undefined) {
    const u = state.units[targetUid];
    if (!u) throw new Error("Cible introuvable : cette unité n'existe plus.");
    if (u.side !== side) throw new Error("Cible invalide pour ce scope d'effet.");
    return [u];
  }
  const candidates = allUnitsOfSide(state, side);
  if (candidates.length === 0) throw new Error("Aucune unité cible disponible pour cet effet.");
  // Auto-ciblage : buff → valeur de stat la plus haute ; dégâts → PV les plus bas.
  let best = candidates[0];
  let bestScore = stat ? effectiveStats(state, best, rules)[stat] : best.hp;
  for (const u of candidates.slice(1)) {
    const score = stat ? effectiveStats(state, u, rules)[stat] : u.hp;
    if (score > bestScore) {
      best = u;
      bestScore = score;
    }
  }
  return [best];
}

/* ------------------------------------------------------------------ */
/* Petits utilitaires de log/noms                                        */
/* ------------------------------------------------------------------ */

function logLine(state: GameState, side: Side | null, text: string): void {
  state.log.push({ turn: state.turn, phase: "command", side, text });
}

function nameOf(unit: UnitInstance): string {
  return getCard(unit.defId).name;
}

function statName(stat: StatId): string {
  switch (stat) {
    case "off":
      return "Offensive";
    case "def":
      return "Défensive";
    case "mob":
      return "Mobilité";
    case "tac":
      return "Tactique";
  }
}

