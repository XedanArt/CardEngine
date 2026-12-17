/**
 * Fuzz : séquences d'actions aléatoires (RNG pur threadé manuellement,
 * sans toucher au rngState d'état) pour vérifier que le moteur :
 * - ne plante jamais (toute action illégale lève une Error française, capturée et ignorée) ;
 * - maintient ses invariants après chaque action acceptée.
 */

import { describe, it, expect } from "vitest";
import {
  createGame,
  applyAction,
  randomInt,
  capacityFor,
  DEFAULT_RULES,
  type GameState,
  type GameAction,
  type Side,
  type Stance,
} from "../src/game";
import { SECTORS } from "./helpers";

const STANCES: Stance[] = ["offensive", "defensive", "mobility", "tactical"];
const POSITIONS = ["rear", "front", "incursion"] as const;

/** Petit contexte RNG threadé manuellement (mulberry32 pur via randomInt). */
interface Ctx {
  rng: number;
}

function pick(ctx: Ctx, max: number): number {
  if (max <= 0) return 0;
  const r = randomInt(ctx.rng, max);
  ctx.rng = r.state;
  return r.value;
}

function uidsOfSide(state: GameState, side: Side): string[] {
  return Object.keys(state.units).filter((uid) => state.units[uid].side === side);
}

/** Propose une action candidate aléatoire, ou null si rien de candidat-able. */
function randomAction(state: GameState, ctx: Ctx): GameAction | null {
  const side = pick(ctx, 2) === 0 ? "player" : "enemy";
  const kind = pick(ctx, 9);
  const hand = state.players[side].hand;
  const myUnits = uidsOfSide(state, side);

  switch (kind) {
    case 0:
      return { type: "pass", side };
    case 1: {
      if (state.turn !== 1 || state.players[side].mulliganDone) return null;
      const n = 1 + pick(ctx, 2); // 1 ou 2 cartes
      const indices: number[] = [];
      for (let i = 0; i < n && hand.length > 0; i++) indices.push(pick(ctx, hand.length));
      return indices.length > 0 ? { type: "mulligan", side, handIndices: indices } : null;
    }
    case 2: {
      if (hand.length === 0) return null;
      return {
        type: "deploy",
        side,
        handIndex: pick(ctx, hand.length),
        sector: SECTORS[pick(ctx, SECTORS.length)],
        stance: STANCES[pick(ctx, STANCES.length)],
      };
    }
    case 3: {
      if (myUnits.length === 0) return null;
      return {
        type: "move",
        side,
        unitUid: myUnits[pick(ctx, myUnits.length)],
        to: POSITIONS[pick(ctx, POSITIONS.length)],
      };
    }
    case 4: {
      if (myUnits.length === 0) return null;
      const enemyUnits = uidsOfSide(state, side === "player" ? "enemy" : "player");
      const target = enemyUnits.length > 0 && pick(ctx, 3) === 0 ? enemyUnits[pick(ctx, enemyUnits.length)] : null;
      return { type: "attack", side, attackerUid: myUnits[pick(ctx, myUnits.length)], targetUid: target };
    }
    case 5: {
      if (myUnits.length === 0) return null;
      return {
        type: "stance",
        side,
        unitUid: myUnits[pick(ctx, myUnits.length)],
        stance: STANCES[pick(ctx, STANCES.length)],
      };
    }
    case 6: {
      if (hand.length === 0) return null;
      const cible = myUnits.length > 0 && pick(ctx, 2) === 0 ? myUnits[pick(ctx, myUnits.length)] : undefined;
      return { type: "playTactic", side, handIndex: pick(ctx, hand.length), targetUid: cible };
    }
    case 7: {
      if (hand.length === 0 || myUnits.length === 0) return null;
      return { type: "playEquipment", side, handIndex: pick(ctx, hand.length), targetUnitUid: myUnits[pick(ctx, myUnits.length)] };
    }
    default: {
      if (hand.length === 0) return null;
      return { type: "playSupport", side, handIndex: pick(ctx, hand.length), sector: SECTORS[pick(ctx, SECTORS.length)] };
    }
  }
}

/** Vérifie les invariants d'état après chaque action acceptée. */
function checkInvariants(state: GameState): void {
  const r = DEFAULT_RULES;

  for (const side of ["player", "enemy"] as const) {
    const p = state.players[side];
    expect(p.pc).toBeGreaterThanOrEqual(0);
    expect(p.hand.length).toBeLessThanOrEqual(r.maxHand);
    expect(p.baseHp).toBeGreaterThanOrEqual(0);
    expect(p.baseHp).toBeLessThanOrEqual(r.baseHp);
    expect(p.deck.length).toBeGreaterThanOrEqual(0);
  }

  // Capacités par position respectées.
  const counts = new Map<string, number>();
  for (const uid of Object.keys(state.units)) {
    const u = state.units[uid];
    expect(u.hp).toBeGreaterThan(0);
    expect(u.hp).toBeLessThanOrEqual(u.maxHp);

    const key = `${u.side}:${u.sector}:${u.position}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
    expect(counts.get(key)!).toBeLessThanOrEqual(capacityFor(r, u.position));
  }

  // Une partie terminée est toujours en phase "over" avec un vainqueur.
  if (state.phase === "over") {
    expect(state.winner).not.toBeNull();
  }
}

describe("fuzz : invariants sur séquences aléatoires", () => {
  it("maintient les invariants sur 8 seeds × 250 actions", () => {
    const seeds = [1, 2, 3, 42, 123, 999, 2024, 7];
    let totalAccepted = 0;

    for (const seed of seeds) {
      let state = createGame({ seed: seed * 7919 });
      const ctx: Ctx = { rng: seed | 0 };

      for (let step = 0; step < 250 && state.phase === "command"; step++) {
        checkInvariants(state);

        const action = randomAction(state, ctx);
        if (action === null) continue;

        try {
          state = applyAction(state, action);
          totalAccepted += 1;
        } catch {
          // Action illégale : le moteur lève une Error française, on l'ignore.
        }
      }

      checkInvariants(state);
      // Le fuzz doit avoir produit au moins un changement d'état par seed.
      expect(state.log.length).toBeGreaterThan(0);
    }

    // Garde-fou de sanité : le fuzz a réellement exercé le moteur.
    expect(totalAccepted).toBeGreaterThan(0);
  });
});