/**
 * Utilitaires de test du moteur « jeu de secteurs ».
 *
 * Technique : on crée une partie via createGame puis on mute directement
 * l'état AVANT applyAction (qui fait un structuredClone). Cela permet
 * d'injecter des unités dans des positions précises sans rejouer des
 * manches entières. Déterministe et légitime pour des tests unitaires.
 */

import {
  createGame,
  getCard,
  DEFAULT_RULES,
  type GameState,
  type Side,
  type SectorIndex,
  type Position,
  type Stance,
  type UnitInstance,
} from "../src/game";

/** Nouvelle partie propre (seed fixe par défaut). */
export function fresh(seed = 1): GameState {
  return createGame({ seed });
}

export interface InjectOptions {
  uid: string;
  defId: string;
  side: Side;
  sector: SectorIndex;
  position?: Position;
  stance?: Stance;
  /** Manche d'arrivée au front (0 = jamais). Par défaut : manche précédente. */
  frontSinceTurn?: number;
  /** Manche d'arrivée en incursion (0 = jamais). Par défaut : manche précédente. */
  incursionSinceTurn?: number;
  movedLastTurn?: boolean;
  /** Dégâts déjà subis (pour tester l'élimination). */
  hp?: number;
}

/**
 * Injecte une unité opérationnelle directement dans l'état.
 * Les valeurs par défaut la rendent « fraîchement arrivée la manche
 * précédente » (au front), ce qui correspond au parcours standard.
 */
export function injectUnit(state: GameState, opts: InjectOptions): UnitInstance {
  const card = getCard(opts.defId);
  if (!card.stats) throw new Error(`injectUnit : ${opts.defId} n'est pas une unité.`);
  const position = opts.position ?? "front";
  const unit: UnitInstance = {
    uid: opts.uid,
    defId: opts.defId,
    side: opts.side,
    sector: opts.sector,
    position,
    hp: opts.hp ?? card.stats.hp,
    maxHp: card.stats.hp,
    stance: opts.stance ?? card.stance ?? "offensive",
    actedThisTurn: false,
    movedThisTurn: false,
    movedLastTurn: opts.movedLastTurn ?? false,
    arrivedTurn: state.turn - 1,
    frontSinceTurn: opts.frontSinceTurn ?? (position === "front" ? state.turn - 1 : 0),
    incursionSinceTurn:
      opts.incursionSinceTurn ?? (position === "incursion" ? state.turn - 1 : 0),
    equipment: null,
    dodgeUsedTurn: 0,
    counterUsedTurn: 0,
    marked: false,
    adaptations: {},
    statMods: {},
  };
  state.units[opts.uid] = unit;
  return unit;
}

/** Force la main d'un côté à une liste de defIds (test déterministe). */
export function setHand(state: GameState, side: Side, defIds: string[]): void {
  state.players[side].hand = [...defIds];
}

/** Force les PC d'un côté. */
export function setPc(state: GameState, side: Side, pc: number): void {
  state.players[side].pc = pc;
}

/** Force les PV de base d'un côté. */
export function setBaseHp(state: GameState, side: Side, hp: number): void {
  state.players[side].baseHp = hp;
}

/** Les 5 secteurs du terrain, indexés 0..4 (pour les boucles de tests). */
export const SECTORS: SectorIndex[] = [0, 1, 2, 3, 4];

export { DEFAULT_RULES, getCard };