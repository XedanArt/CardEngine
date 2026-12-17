/**
 * Déterminisme : un même seed doit produire une partie strictement
 * identique (JSON final égal), et deux seeds doivent produire
 * des mélanges de deck différents.
 */

import { describe, it, expect } from "vitest";
import {
  createGame,
  applyAction,
  chooseEnemyAction,
  canAct,
  canAttackBase,
  canPay,
  DEFAULT_RULES,
  type GameState,
  type GameAction,
} from "../src/game";

/**
 * Politique déterministe du joueur : attaquer la base adverse dès que
 * c'est légal, sinon passer. Sert uniquement de pilote de simulation.
 */
function playerPolicy(state: GameState): GameAction {
  if (state.players.player.passed) {
    throw new Error("playerPolicy : le joueur a déjà passé pour cette manche");
  }
  for (const uid of Object.keys(state.units)) {
    const u = state.units[uid];
    if (u.side !== "player") continue;
    if (canAct(state, u) && canAttackBase(state, u) && canPay(state, "player", DEFAULT_RULES.costAttack)) {
      return { type: "attack", side: "player", attackerUid: uid, targetUid: null };
    }
  }
  return { type: "pass", side: "player" };
}

/** Simule une partie complète : le joueur suit une politique fixe, l'IA est gloutonne. */
function simulate(seed: number, maxTurns = 200): GameState {
  let state = createGame({ seed });
  let guard = 0;
  while (state.phase === "command" && state.turn <= maxTurns) {
    guard += 1;
    if (guard > 10_000) throw new Error("simulation : garde-fou dépassé");

    if (!state.players.player.passed) {
      state = applyAction(state, playerPolicy(state));
    }
    // L'IA joue jusqu'à passer ; son pass déclenche endTurn (le joueur a déjà passé).
    while (state.phase === "command" && !state.players.enemy.passed) {
      const action = chooseEnemyAction(state);
      if (action === null) break;
      state = applyAction(state, action);
    }
  }
  return state;
}

describe("déterminisme", () => {
  it("un même seed produit des parties strictement identiques", () => {
    const a = simulate(42);
    const b = simulate(42);

    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(a.phase).toBe("over");
    expect(a.winner).not.toBeNull();
  });

  it("un même seed avec un seed différent produit des mélanges de deck différents", () => {
    const a = createGame({ seed: 1 });
    const b = createGame({ seed: 2 });

    expect(a.players.player.hand).not.toEqual(b.players.player.hand);
  });

  it("la partie simulée se termine par un vainqueur déclaré", () => {
    for (const seed of [7, 123, 2024]) {
      const state = simulate(seed);
      expect(state.phase).toBe("over");
      expect(state.winner).not.toBeNull();
      expect(["territory", "elimination", "draw"]).toContain(state.victoryType);
    }
  });
});