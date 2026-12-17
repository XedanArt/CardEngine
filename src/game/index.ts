/**
 * API publique du moteur de jeu.
 *
 * Seule la partie `src/game/` est déterministe et indépendante de l'UI.
 * Toute modification d'état passe par applyAction.
 */

// Types
export type * from "./types";

// Règles et données
export { DEFAULT_RULES, ENVIRONMENTS, type GameRules } from "./rules";
export { ALL_CARDS, getCard, cardsOfArchetype, validateDeck, STARTER_DECKS } from "./cards";

// Cycle de partie
export { createGame, applyMulligan, drawCards, endTurn, checkGameEnd, logLine, type CreateGameOptions } from "./state";
export { applyAction } from "./engine";
export { chooseEnemyAction } from "./ai";

// Requêtes (utilisées par l'UI pour afficher les actions légales)
export {
  unitKeywords,
  effectiveStats,
  hasKeyword,
  allUnitsOfSide,
  unitsAt,
  isOperational,
  capacityFor,
  canPay,
  canAct,
  legalMoves,
  enemyOf,
  attackableTargets,
  canAttackBase,
  canDeploy,
  canPlayTactic,
} from "./query";

// RNG déterministe (tests et simulations)
export { nextRngState, random, randomInt, shuffled, deterministicInsert, type Rng } from "./rng";