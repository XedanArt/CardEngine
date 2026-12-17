/**
 * Requêtes du moteur : statistiques effectives et légalité des actions.
 * Aucune mutation d'état ici ; tout est dérivé de GameState + GameRules.
 */

import type {
  GameState,
  UnitInstance,
  Side,
  Position,
  SectorIndex,
  StatId,
  Stance,
  Keyword,
  CardDef,
} from "./types";
import type { GameRules } from "./rules";
import { ENVIRONMENTS } from "./rules";
import { getCard } from "./cards";

/* ------------------------------------------------------------------ */
/* Mots-clés d'une unité (carté + équipement)                           */
/* ------------------------------------------------------------------ */

export function unitKeywords(state: GameState, unit: UnitInstance): Keyword[] {
  const def = getCard(unit.defId);
  let kws: Keyword[] = def.keywords ? def.keywords.slice() : [];
  if (unit.equipment) {
    const eq = getCard(unit.equipment);
    if (eq.equipKeywords) kws = kws.concat(eq.equipKeywords);
  }
  return kws;
}

function stanceStatBonus(stance: Stance, rules: GameRules): Partial<Record<StatId, number>> {
  switch (stance) {
    case "offensive":
      return { off: rules.stanceBonus };
    case "defensive":
      return { def: rules.stanceBonus };
    case "tactical":
      return { tac: rules.stanceBonus };
    default:
      return {}; // mobilité : aucune stat bonus, protection via esquive
  }
}

/* ------------------------------------------------------------------ */
/* Statistiques effectives                                              */
/* ------------------------------------------------------------------ */

export interface EffectiveStats {
  off: number;
  def: number;
  mob: number;
  tac: number;
}

/**
 * Calcule les statistiques effectives d'une unité :
 * base carte → équipement → statMods permanents → adaptations →
 * posture → environnement (front uniquement) → mots-clés → soutien de secteur.
 */
export function effectiveStats(state: GameState, unit: UnitInstance, rules: GameRules): EffectiveStats {
  const def = getCard(unit.defId);
  const s: EffectiveStats = {
    off: def.stats ? def.stats.off : 0,
    def: def.stats ? def.stats.def : 0,
    mob: def.stats ? def.stats.mob : 0,
    tac: def.stats ? def.stats.tac : 0,
  };
  const add = (stat: StatId, v: number) => {
    s[stat] += v;
  };
  const STAT_IDS: StatId[] = ["off", "def", "mob", "tac"];

  // 1. Équipement actif
  if (unit.equipment) {
    const eq = getCard(unit.equipment);
    const es = eq.equipStats;
    if (es) {
      for (const stat of STAT_IDS) {
        const v = es[stat];
        if (v) add(stat, v);
      }
    }
  }

  // 2. Modifications permanentes issues d'effets (prédation, tactiques...)
  for (const stat of STAT_IDS) {
    const v = unit.statMods[stat];
    if (v) add(stat, v);
  }

  // 3. Adaptations persistantes (mot-clé Adaptation)
  for (const stat of STAT_IDS) {
    const v = unit.adaptations[stat];
    if (v) add(stat, v);
  }

  // 4. Posture
  const sb = stanceStatBonus(unit.stance, rules);
  for (const stat of STAT_IDS) {
    const v = sb[stat];
    if (v) add(stat, v);
  }

  // 5. Environnement — uniquement en position front (règle établie)
  if (unit.position === "front") {
    const env = ENVIRONMENTS.find((e) => e.id === state.sectors[unit.sector].env);
    if (env) {
      const tags = def.tags ? def.tags : [];
      if (tags.includes(env.buffTag)) add(env.buffStat, env.buffAmount);
      if (env.debuffTag && env.debuffStat && env.debuffAmount) {
        if (tags.includes(env.debuffTag)) add(env.debuffStat, -env.debuffAmount);
      }
    }
  }

  // 6. Mots-clés conditionnels (meute, synchro, instinct, territorialité)
  const kws = unitKeywords(state, unit);
  const allies = allUnitsOfSide(state, unit.side).filter((a) => a.sector === unit.sector);
  for (const kw of kws) {
    switch (kw.k) {
      case "meute": {
        const n = allies.filter((a) => a.uid !== unit.uid && hasKeyword(a, "meute")).length;
        if (n >= kw.minAllies) add(kw.stat, kw.bonus);
        break;
      }
      case "synchro": {
        const n = allies.filter((a) => a.uid !== unit.uid && hasKeyword(a, "synchro")).length;
        add(kw.stat, Math.min(kw.max, n) * kw.bonusPerAlly);
        break;
      }
      case "instinct": {
        const solo = allies.length === 1;
        const frontAllies = allies.filter((a) => a.position === "front").length;
        if (kw.condition === "solo-sector" && solo) add(kw.stat, kw.bonus);
        if (kw.condition === "own-front" && frontAllies === 1 && unit.position === "front") add(kw.stat, kw.bonus);
        break;
      }
      case "territorialite": {
        const held = Math.max(0, state.turn - unit.frontSinceTurn);
        add(kw.stat, Math.min(kw.max, held) * kw.bonus);
        break;
      }
      default:
        break; // percée, esquive, contre, marquage, reconnaissance, couverture : traités ailleurs
    }
  }

  // 7. Soutien de secteur (1 actif max par secteur) : unités du front du côté propriétaire
  const sup = state.sectors[unit.sector].support;
  if (sup && sup.side === unit.side && unit.position === "front") {
    const sd = getCard(sup.defId);
    if (sd.supportStat && sd.supportBonus) add(sd.supportStat, sd.supportBonus);
  }

  return s;
}

export function hasKeyword(unit: UnitInstance, k: Keyword["k"]): boolean {
  // Note : ne résout pas l'équipement (évite la dépendance au state) ;
  // les équipements n'ajoutent pas de mots-clés conditionnels au MVP.
  const def = getCard(unit.defId);
  return (def.keywords ? def.keywords : []).some((x) => x.k === k);
}

/* ------------------------------------------------------------------ */
/* Vue d'ensemble des unités                                             */
/* ------------------------------------------------------------------ */

export function allUnitsOfSide(state: GameState, side: Side): UnitInstance[] {
  return Object.values(state.units).filter((u) => u.side === side);
}

export function unitsAt(state: GameState, side: Side, sector: SectorIndex, position: Position): UnitInstance[] {
  return allUnitsOfSide(state, side).filter((u) => u.sector === sector && u.position === position);
}

/** Une unité est opérationnelle si elle n'a pas encore agi cette manche. */
export function isOperational(unit: UnitInstance): boolean {
  return !unit.actedThisTurn;
}

function countAt(state: GameState, side: Side, sector: SectorIndex, position: Position): number {
  return unitsAt(state, side, sector, position).length;
}

/* ------------------------------------------------------------------ */
/* Légalités d'action                                                    */
/* ------------------------------------------------------------------ */

export function capacityFor(rules: GameRules, position: Position): number {
  switch (position) {
    case "rear":
      return rules.capacityRear;
    case "front":
      return rules.capacityFront;
    case "incursion":
      return rules.capacityIncursion;
  }
}

/** Le joueur peut-il encore payer une action de ce coût ? */
export function canPay(state: GameState, side: Side, cost: number): boolean {
  return state.players[side].pc >= cost;
}

/** Une unité peut-elle recevoir une action de commandement cette manche ? */
export function canAct(state: GameState, unit: UnitInstance): boolean {
  return !unit.actedThisTurn;
}

/**
 * Transitions de position légales pour une unité (avant coût PC).
 * - rear → front : capacité front non atteinte.
 * - front → incursion : capacité incursion OK, aucune unité ennemie
 *   opérationnelle au front du secteur, et au moins une manche complète
 *   passée au front (turn > frontSinceTurn).
 * - incursion → front : retraite, capacité front non atteinte.
 * - Changement de secteur : jamais autorisé par défaut.
 */
export function legalMoves(state: GameState, unit: UnitInstance, rules: GameRules): Position[] {
  if (!canAct(state, unit)) return [];
  const moves: Position[] = [];
  const from = unit.position;
  if (from === "rear") {
    if (countAt(state, unit.side, unit.sector, "front") < rules.capacityFront) moves.push("front");
  } else if (from === "front") {
    const blocked = unitsAt(state, enemyOf(unit.side), unit.sector, "front").some(isOperational);
    const fullTurnPassed = state.turn > unit.frontSinceTurn;
    if (!blocked && fullTurnPassed && countAt(state, unit.side, unit.sector, "incursion") < rules.capacityIncursion) {
      moves.push("incursion");
    }
  } else {
    // incursion → front (retraite)
    if (countAt(state, unit.side, unit.sector, "front") < rules.capacityFront) moves.push("front");
  }
  return moves;
}

export function enemyOf(side: Side): Side {
  return side === "player" ? "enemy" : "player";
}

/**
 * Cibles d'attaque légales pour une unité.
 * MVP 🧪 : toute unité ennemie du même secteur (toutes positions).
 * La base adverse est attaquable si l'attaquant est en incursion depuis
 * une manche précédente.
 */
export function attackableTargets(state: GameState, unit: UnitInstance, rules: GameRules): { targetUid: string | null }[] {
  if (!canAct(state, unit)) return [];
  const targets: { targetUid: string | null }[] = [];
  const enemies = allUnitsOfSide(state, enemyOf(unit.side)).filter((u) => u.sector === unit.sector);
  for (const u of enemies) targets.push({ targetUid: u.uid });
  if (canAttackBase(state, unit)) targets.push({ targetUid: null });
  return targets;
}

/** Attaque de base : incursion + au moins une manche complète passée en incursion. */
export function canAttackBase(state: GameState, unit: UnitInstance): boolean {
  return unit.position === "incursion" && unit.incursionSinceTurn > 0 && state.turn > unit.incursionSinceTurn;
}

/** Déploiement légal ? (capacité arrière-garde + PC + carte unité en main) */
export function canDeploy(state: GameState, side: Side, handIndex: number, sector: SectorIndex, rules: GameRules): boolean {
  const p = state.players[side];
  const defId = p.hand[handIndex];
  if (defId === undefined) return false;
  const def = getCard(defId);
  if (def.kind !== "unit") return false;
  if (p.pc < def.cost) return false;
  return countAt(state, side, sector, "rear") < rules.capacityRear;
}

/** Une carte tactique est-elle jouable ? (coût ; cible éventuellement requise) */
export function canPlayTactic(state: GameState, side: Side, handIndex: number, rules: GameRules): boolean {
  const p = state.players[side];
  const defId = p.hand[handIndex];
  if (defId === undefined) return false;
  return p.pc >= getCard(defId).cost;
}