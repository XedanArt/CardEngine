/**
 * Moteur de règles — point d'entrée unique du jeu.
 *
 * Pureté : applyAction applique l'action sur un clone profond et retourne
 * un nouvel état. Toute mutation d'état passe par ici.
 * Les actions illégales lèvent une Error avec un message français clair.
 *
 * Déterminisme : aucune source d'aléa externe (le RNG est porté par l'état).
 */

import type { GameState, GameAction, SectorIndex } from "./types";
import { DEFAULT_RULES, type GameRules } from "./rules";
import { getCard } from "./cards";
import { canPay, canAct, canDeploy, legalMoves, attackableTargets, canAttackBase } from "./query";
import { performAttack } from "./combat";
import { resolveEffects } from "./effects";
import { applyMulligan, checkGameEnd, endTurn, logLine } from "./state";

type DeployAction = Extract<GameAction, { type: "deploy" }>;
type MoveAction = Extract<GameAction, { type: "move" }>;
type AttackAction = Extract<GameAction, { type: "attack" }>;
type StanceAction = Extract<GameAction, { type: "stance" }>;
type TacticAction = Extract<GameAction, { type: "playTactic" }>;
type EquipmentAction = Extract<GameAction, { type: "playEquipment" }>;
type SupportAction = Extract<GameAction, { type: "playSupport" }>;
type PassAction = Extract<GameAction, { type: "pass" }>;
type MulliganAction = Extract<GameAction, { type: "mulligan" }>;

/**
 * Applique une action de jeu et retourne le nouvel état (clone profond).
 * Lève une Error si l'action est illégale.
 */
export function applyAction(state: GameState, action: GameAction, rules: GameRules = DEFAULT_RULES): GameState {
  if (state.phase === "over") {
    throw new Error("La partie est terminée.");
  }
  const draft: GameState = structuredClone(state);
  switch (action.type) {
    case "mulligan":
      applyMulligan(draft, action.side, action.handIndices, rules);
      break;
    case "deploy":
      doDeploy(draft, action, rules);
      break;
    case "move":
      doMove(draft, action, rules);
      break;
    case "attack":
      doAttack(draft, action, rules);
      break;
    case "stance":
      doStance(draft, action, rules);
      break;
    case "playTactic":
      doPlayTactic(draft, action, rules);
      break;
    case "playEquipment":
      doPlayEquipment(draft, action, rules);
      break;
    case "playSupport":
      doPlaySupport(draft, action, rules);
      break;
    case "pass":
      doPass(draft, action, rules);
      break;
    default: {
      const unknown = action as GameAction;
      throw new Error(`Action inconnue : ${String((unknown as { type?: string }).type)}.`);
    }
  }
  // Victoire par élimination : immédiate après chaque action (règle établie §2).
  checkGameEnd(draft);
  return draft;
}

/* ------------------------------------------------------------------ */
/* Déploiement                                                          */
/* ------------------------------------------------------------------ */

function doDeploy(state: GameState, a: DeployAction, rules: GameRules): void {
  const p = state.players[a.side];
  const defId = p.hand[a.handIndex];
  if (defId === undefined) throw new Error("Déploiement : carte en main invalide.");
  const card = getCard(defId);
  if (card.kind !== "unit") throw new Error("Déploiement : la carte jouée n'est pas une unité.");
  if (!canDeploy(state, a.side, a.handIndex, a.sector, rules)) {
    throw new Error(`Déploiement : emplacement saturé, PC insuffisants ou carte invalide (coût ${card.cost} PC).`);
  }
  p.pc -= card.cost;
  p.hand.splice(a.handIndex, 1);

  const uid = `u${state.nextUid++}`;
  const hp = card.stats ? card.stats.hp : 1;
  state.units[uid] = {
    uid,
    defId,
    side: a.side,
    sector: a.sector,
    position: "rear",
    hp,
    maxHp: hp,
    stance: a.stance ?? card.stance ?? "offensive",
    // Le déploiement compte comme l'activation de l'unité pour la manche (§7).
    actedThisTurn: true,
    movedThisTurn: false,
    movedLastTurn: false,
    arrivedTurn: state.turn,
    frontSinceTurn: 0,
    incursionSinceTurn: 0,
    equipment: null,
    dodgeUsedTurn: 0,
    counterUsedTurn: 0,
    marked: false,
    adaptations: {},
    statMods: {},
  };
  logLine(state, a.side, `${card.name} déployé(e) en arrière-garde du secteur ${a.sector + 1} (${card.cost} PC, posture ${a.stance}).`);
}

/* ------------------------------------------------------------------ */
/* Déplacement                                                           */
/* ------------------------------------------------------------------ */

function doMove(state: GameState, a: MoveAction, rules: GameRules): void {
  const unit = state.units[a.unitUid];
  if (!unit) throw new Error("Déplacement : unité introuvable.");
  if (unit.side !== a.side) throw new Error("Déplacement : cette unité n'est pas la vôtre.");
  if (!canAct(state, unit)) throw new Error("Déplacement : cette unité a déjà agi cette manche.");
  if (!legalMoves(state, unit, rules).includes(a.to)) {
    throw new Error("Déplacement : destination illégale (capacité ou restrictions de progression).");
  }
  if (!canPay(state, a.side, rules.costMove)) throw new Error(`Déplacement : PC insuffisants (${rules.costMove} requis).`);

  state.players[a.side].pc -= rules.costMove;
  unit.position = a.to;
  unit.actedThisTurn = true;
  unit.movedThisTurn = true;
  if (a.to === "front" && unit.frontSinceTurn === 0) unit.frontSinceTurn = state.turn;
  if (a.to === "incursion") unit.incursionSinceTurn = state.turn;
  logLine(state, a.side, `Unité ${unit.uid} (${getCard(unit.defId).name}) déplacée vers ${positionLabel(a.to)} du secteur ${unit.sector + 1} (${rules.costMove} PC).`);
}

function positionLabel(pos: string): string {
  switch (pos) {
    case "rear":
      return "arrière-garde";
    case "front":
      return "front";
    case "incursion":
      return "incursion";
    default:
      return pos;
  }
}

/* ------------------------------------------------------------------ */
/* Attaque                                                                */
/* ------------------------------------------------------------------ */

function doAttack(state: GameState, a: AttackAction, rules: GameRules): void {
  const attacker = state.units[a.attackerUid];
  if (!attacker) throw new Error("Attaque : unité attaquante introuvable.");
  if (attacker.side !== a.side) throw new Error("Attaque : cette unité n'est pas la vôtre.");
  if (!canAct(state, attacker)) throw new Error("Attaque : cette unité a déjà agi cette manche.");

  if (a.targetUid === null) {
    if (!canAttackBase(state, attacker)) {
      throw new Error("Attaque : impossible d'attaquer la base (il faut occuper l'incursion depuis une manche précédente).");
    }
  } else {
    const targets = attackableTargets(state, attacker, rules);
    if (!targets.some((t) => t.targetUid === a.targetUid)) {
      throw new Error("Attaque : cible hors de portée.");
    }
  }
  if (!canPay(state, a.side, rules.costAttack)) throw new Error(`Attaque : PC insuffisants (${rules.costAttack} requis).`);

  state.players[a.side].pc -= rules.costAttack;
  attacker.actedThisTurn = true;
  performAttack(state, rules, attacker, a.targetUid);
}

/* ------------------------------------------------------------------ */
/* Posture                                                                */
/* ------------------------------------------------------------------ */

function doStance(state: GameState, a: StanceAction, rules: GameRules): void {
  const unit = state.units[a.unitUid];
  if (!unit) throw new Error("Posture : unité introuvable.");
  if (unit.side !== a.side) throw new Error("Posture : cette unité n'est pas la vôtre.");
  if (!canAct(state, unit)) throw new Error("Posture : cette unité a déjà agi cette manche.");
  if (!canPay(state, a.side, rules.costStance)) throw new Error(`Posture : PC insuffisants (${rules.costStance} requis).`);

  state.players[a.side].pc -= rules.costStance;
  unit.stance = a.stance;
  unit.actedThisTurn = true;
  logLine(state, a.side, `Unité ${unit.uid} passe en posture ${a.stance} (${rules.costStance} PC).`);
}

/* ------------------------------------------------------------------ */
/* Cartes non-unité                                                       */
/* ------------------------------------------------------------------ */

function doPlayTactic(state: GameState, a: TacticAction, rules: GameRules): void {
  const p = state.players[a.side];
  const defId = p.hand[a.handIndex];
  if (defId === undefined) throw new Error("Tactique : carte en main invalide.");
  const card = getCard(defId);
  if (card.kind !== "tactic") throw new Error("Tactique : la carte jouée n'est pas une tactique.");
  if (!canPay(state, a.side, card.cost)) throw new Error(`Tactique : PC insuffisants (${card.cost} requis).`);

  p.pc -= card.cost;
  p.hand.splice(a.handIndex, 1);
  p.discard.push(defId);
  logLine(state, a.side, `${card.name} — tactique jouée (${card.cost} PC).`);
  resolveEffects({ state, rules, side: a.side, targetUid: a.targetUid }, card.effects ?? []);
}

function doPlayEquipment(state: GameState, a: EquipmentAction, rules: GameRules): void {
  const p = state.players[a.side];
  const defId = p.hand[a.handIndex];
  if (defId === undefined) throw new Error("Équipement : carte en main invalide.");
  const card = getCard(defId);
  if (card.kind !== "equipment") throw new Error("Équipement : la carte jouée n'est pas un équipement.");
  const unit = state.units[a.targetUnitUid];
  if (!unit) throw new Error("Équipement : unité cible introuvable.");
  if (unit.side !== a.side) throw new Error("Équipement : cible ennemie interdite.");
  if (!canPay(state, a.side, card.cost)) throw new Error(`Équipement : PC insuffisants (${card.cost} requis).`);

  p.pc -= card.cost;
  p.hand.splice(a.handIndex, 1);
  if (unit.equipment) {
    // Une seule équipement actif par unité : l'ancien est remplacé (défaussé).
    const oldId = unit.equipment;
    p.discard.push(oldId);
    logLine(state, a.side, `${getCard(oldId).name} remplacé(e) par ${card.name} (équipement unique par unité).`);
  }
  unit.equipment = defId;
  logLine(state, a.side, `${card.name} équipé(e) sur l'unité ${unit.uid} (${card.cost} PC).`);
}

function doPlaySupport(state: GameState, a: SupportAction, rules: GameRules): void {
  const p = state.players[a.side];
  const defId = p.hand[a.handIndex];
  if (defId === undefined) throw new Error("Soutien : carte en main invalide.");
  const card = getCard(defId);
  if (card.kind !== "support") throw new Error("Soutien : la carte jouée n'est pas un soutien.");
  if (a.sector < 0 || a.sector >= state.sectors.length) throw new Error("Soutien : secteur invalide.");
  if (!canPay(state, a.side, card.cost)) throw new Error(`Soutien : PC insuffisants (${card.cost} requis).`);

  const sector = state.sectors[a.sector as SectorIndex];
  if (sector.support) {
    if (sector.support.side !== a.side) {
      throw new Error("Soutien : ce secteur accueille déjà un soutien adverse.");
    }
    // Remplacement du soutien allié existant.
    p.discard.push(sector.support.defId);
    logLine(state, a.side, `Soutien ${getCard(sector.support.defId).name} remplacé par ${card.name} (1 soutien actif par secteur).`);
  }
  p.pc -= card.cost;
  p.hand.splice(a.handIndex, 1);
  sector.support = { side: a.side, defId };
  logLine(state, a.side, `${card.name} — soutien actif placé au secteur ${a.sector + 1} (${card.cost} PC).`);
}

/* ------------------------------------------------------------------ */
/* Passer                                                                   */
/* ------------------------------------------------------------------ */

function doPass(state: GameState, a: PassAction, rules: GameRules): void {
  const p = state.players[a.side];
  if (p.passed) throw new Error("Ce côté a déjà passé pour cette manche.");
  p.passed = true;
  logLine(state, a.side, `Le côté ${a.side === "player" ? "joueur" : "adverse"} passe.`);
  if (state.players.player.passed && state.players.enemy.passed) {
    endTurn(state, rules);
  }
}