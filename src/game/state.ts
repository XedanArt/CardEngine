/**
 * État de partie : création, pioche, fatigue, fin de manche.
 *
 * Déterminisme : tout aléa passe par state.rngState (rng.ts).
 * Interdit dans src/game/ : Date, Math.random, crypto.
 */

import type { GameState, PlayerState, Side, Archetype } from "./types";
import { DEFAULT_RULES, ENVIRONMENTS, type GameRules } from "./rules";
import { STARTER_DECKS, getCard } from "./cards";
import { shuffled } from "./rng";
import { applyDamageToBase, type EffectContext } from "./effects";
import { applyDomination } from "./territory";

/* ------------------------------------------------------------------ */
/* Création                                                              */
/* ------------------------------------------------------------------ */

export interface CreateGameOptions {
  seed: number;
  /** Archétype du joueur (par défaut mésozoïque ; l'adversaire a l'autre). */
  playerArchetype?: Archetype;
  rules?: GameRules;
}

export function createGame(opts: CreateGameOptions): GameState {
  const rules = opts.rules ?? DEFAULT_RULES;
  const playerArchetype: Archetype = opts.playerArchetype ?? "mesozoic";
  const enemyArchetype: Archetype = playerArchetype === "mesozoic" ? "hunters" : "mesozoic";

  // Secteurs : les 5 environnements dans l'ordre fixe du terrain.
  const sectors = ENVIRONMENTS.slice(0, rules.sectorCount).map((env, i) => ({
    index: i as 0 | 1 | 2 | 3 | 4,
    env: env.id,
    owner: null,
    capture: { player: 0, enemy: 0 },
    contested: false,
    support: null,
  }));

  const state: GameState = {
    seed: opts.seed,
    rngState: opts.seed | 0,
    nextUid: 1,
    turn: 1,
    phase: "command",
    inaugural: "player",
    players: {
      player: emptyPlayer("player", rules),
      enemy: emptyPlayer("enemy", rules),
    },
    sectors,
    units: {},
    log: [],
    winner: null,
    victoryType: null,
  };

  // Mélange des decks (rng seedé, ordre déterministe : player d'abord).
  const pDeck = shuffled({ state: state.rngState }, STARTER_DECKS[playerArchetype]);
  state.rngState = pDeck.rng.state;
  state.players.player.deck = pDeck.result;
  const eDeck = shuffled({ state: state.rngState }, STARTER_DECKS[enemyArchetype]);
  state.rngState = eDeck.rng.state;
  state.players.enemy.deck = eDeck.result;

  // Main de départ.
  drawCards(state, "player", rules.startingHand, rules);
  drawCards(state, "enemy", rules.startingHand, rules);

  logLine(state, null, `Manche 1 — le côté ${labelOf(state.inaugural)} ouvre la manche.`);
  return state;
}

function emptyPlayer(side: Side, rules: GameRules): PlayerState {
  return {
    side,
    baseHp: rules.baseHp,
    pc: rules.pcPerTurn,
    deck: [],
    hand: [],
    discard: [],
    passed: false,
    mulliganDone: false,
  };
}

/* ------------------------------------------------------------------ */
/* Mulligan                                                               */
/* ------------------------------------------------------------------ */

/**
 * Remplace au plus mulliganMax cartes de la main, une seule fois,
 * avant la manche 1. Les cartes remplacées sont remélangées dans le deck,
 * puis on pioche exactement autant de cartes.
 */
export function applyMulligan(state: GameState, side: Side, handIndices: readonly number[], rules: GameRules): void {
  if (state.turn !== 1) throw new Error("Le mulligan n'est possible que avant la manche 1.");
  const p = state.players[side];
  if (p.mulliganDone) throw new Error("Le mulligan est une seule fois par partie.");
  if (handIndices.length > rules.mulliganMax) throw new Error(`Mulligan : ${rules.mulliganMax} cartes maximum.`);
  for (const i of handIndices) {
    if (!Number.isInteger(i) || i < 0 || i >= p.hand.length) {
      throw new Error("Mulligan : index de main invalide.");
    }
  }
  // Retrait en ordre décroissant pour ne pas décaler les index.
  const sorted = [...new Set(handIndices)].sort((a, b) => b - a);
  const replaced: string[] = [];
  for (const i of sorted) replaced.push(p.hand.splice(i, 1)[0]);
  // Remélange déterministe des cartes remplacées dans le deck.
  const res = shuffled({ state: state.rngState }, replaced);
  state.rngState = res.rng.state;
  for (let i = res.result.length - 1; i >= 0; i--) {
    p.deck.unshift(res.result[i]);
  }
  drawCards(state, side, replaced.length, rules);
  p.mulliganDone = true;
  logLine(state, side, `Mulligan : ${replaced.length} carte(s) remplacée(s).`);
}

/* ------------------------------------------------------------------ */
/* Pioche et fatigue                                                      */
/* ------------------------------------------------------------------ */

export function drawCards(state: GameState, side: Side, n: number, rules?: GameRules): void {
  const r = rules ?? DEFAULT_RULES;
  const p = state.players[side];
  for (let i = 0; i < n; i++) {
    if (p.deck.length === 0) {
      // Deck épuisé : fatigue 🧪 (valeur expérimentale).
      applyDamageToBase({ state, rules: r, side } as EffectContext, side, r.fatigueDamage, "deck épuisé");
      continue;
    }
    p.hand.push(p.deck.pop()!);
  }
  // Main maximale : défausse auto du haut (documenté : MVP, pop simple).
  while (p.hand.length > r.maxHand) {
    const burned = p.hand.pop()!;
    p.discard.push(burned);
    logLine(state, side, `Main pleine : ${nameOfDef(burned)} défaussée.`);
  }
}

/* ------------------------------------------------------------------ */
/* Fin de manche                                                          */
/* ------------------------------------------------------------------ */

/**
 * Appelé quand les deux côtés ont passé pendant la phase de commandement.
 * Ordre : domination → victoire → préparation de la manche suivante.
 */
export function endTurn(state: GameState, rules: GameRules): void {
  if (state.phase === "over") return;

  // Phase 4 : domination (voir territory.ts).
  applyDomination(state, rules);

  // Vérification des conditions de victoire.
  const winner = checkVictory(state, rules);
  if (winner) {
    state.phase = "over";
    state.winner = winner.winner;
    state.victoryType = winner.type;
    logLine(state, null, winner.text);
    return;
  }

  // Manche suivante.
  state.turn += 1;
  state.inaugural = state.inaugural === "player" ? "enemy" : "player";
  for (const side of ["player", "enemy"] as Side[]) {
    const p = state.players[side];
    p.passed = false;
    p.pc = rules.pcPerTurn;
    drawCards(state, side, 1, rules);
  }
  // Réinitialisation des marqueurs d'activation des unités (cahier des charges §6).
  // movedLastTurn conserve l'info « a bougé la manche précédente » (esquive).
  for (const unit of Object.values(state.units)) {
    unit.movedLastTurn = unit.movedThisTurn;
    unit.movedThisTurn = false;
    unit.actedThisTurn = false;
  }
  logLine(state, null, `Manche ${state.turn} — le côté ${labelOf(state.inaugural)} ouvre la manche.`);
}

/**
 * Vérifie une fin de partie immédiate par élimination de base (règle établie :
 * la victoire par élimination est immédiate ; la victoire territoriale n'est
 * vérifiée qu'en phase de domination, donc pas ici).
 */
export function checkGameEnd(state: GameState): void {
  if (state.phase === "over") return;
  const playerDead = state.players.player.baseHp <= 0;
  const enemyDead = state.players.enemy.baseHp <= 0;
  if (!playerDead && !enemyDead) return;
  state.phase = "over";
  if (playerDead && enemyDead) {
    state.winner = "draw";
    state.victoryType = "draw";
    logLine(state, null, "Partie nulle : les deux bases sont détruites simultanément.");
  } else if (playerDead) {
    state.winner = "enemy";
    state.victoryType = "elimination";
    logLine(state, null, "Victoire adverse par élimination : base joueur détruite.");
  } else {
    state.winner = "player";
    state.victoryType = "elimination";
    logLine(state, null, "Victoire du joueur par élimination : base adverse détruite.");
  }
}

export interface VictoryResult {
  winner: GameState["winner"];
  type: GameState["victoryType"];
  text: string;
}

function checkVictory(state: GameState, rules: GameRules): VictoryResult | null {
  const playerDead = state.players.player.baseHp <= 0;
  const enemyDead = state.players.enemy.baseHp <= 0;
  if (playerDead && enemyDead) {
    return { winner: "draw", type: "draw", text: "Partie nulle : les deux bases sont détruites simultanément." };
  }
  if (playerDead) return { winner: "enemy", type: "elimination", text: "Victoire adverse par élimination : base joueur détruite." };
  if (enemyDead) return { winner: "player", type: "elimination", text: "Victoire du joueur par élimination : base adverse détruite." };

  // Victoire territoriale : ≥ victorySectors secteurs conquis ET non contestés.
  const playerSectors = countOwnedUncontested(state, "player");
  const enemySectors = countOwnedUncontested(state, "enemy");
  if (playerSectors >= rules.victorySectors && enemySectors >= rules.victorySectors) {
    return { winner: "draw", type: "draw", text: "Partie nulle : victoire territoriale simultanée." };
  }
  if (playerSectors >= rules.victorySectors) {
    return { winner: "player", type: "territory", text: `Victoire du joueur par domination territoriale (${playerSectors} secteurs).` };
  }
  if (enemySectors >= rules.victorySectors) {
    return { winner: "enemy", type: "territory", text: `Victoire adverse par domination territoriale (${enemySectors} secteurs).` };
  }
  return null;
}

function countOwnedUncontested(state: GameState, side: Side): number {
  return state.sectors.filter((s) => s.owner === side && !s.contested).length;
}

/* ------------------------------------------------------------------ */
/* Log                                                                   */
/* ------------------------------------------------------------------ */

export function logLine(state: GameState, side: Side | null, text: string): void {
  state.log.push({ turn: state.turn, phase: state.phase, side, text });
}

function labelOf(side: Side): string {
  return side === "player" ? "joueur" : "adverse";
}

function nameOfDef(defId: string): string {
  return getCard(defId).name;
}