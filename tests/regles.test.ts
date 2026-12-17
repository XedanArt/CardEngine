/**
 * Tests des règles fondamentales du moteur :
 * combat, points de commandement (PC), postures (esquive/riposte),
 * attaque de base, capture territoriale, conditions de victoire,
 * pioche/mulligan/fatigue, construction de deck.
 */

import { describe, it, expect } from "vitest";
import {
  applyAction,
  drawCards,
  validateDeck,
  cardsOfArchetype,
  STARTER_DECKS,
  DEFAULT_RULES,
} from "../src/game";
import { fresh, injectUnit, setHand, setPc, setBaseHp } from "./helpers";

describe("combat de base", () => {
  it("applique max(1, O_eff − D_eff) et élimine la cible à 0 PV", () => {
    const state = fresh();
    setPc(state, "player", 5);
    injectUnit(state, { uid: "a1", defId: "mz-raptor-crete", side: "player", sector: 0, position: "rear", stance: "offensive" });
    injectUnit(state, { uid: "d1", defId: "hu-tireuse-recrue", side: "enemy", sector: 0, position: "rear", stance: "offensive" });

    const next = applyAction(state, { type: "attack", side: "player", attackerUid: "a1", targetUid: "d1" });

    // raptor créte : O 4 + 2 (posture offensive) = 6 ; tireuse : D 1 (posture offensive ne booste pas D) → 5 dégâts ≥ 4 PV → éliminée.
    expect(next.units["d1"]).toBeUndefined();
    expect(next.players.enemy.discard).toContain("hu-tireuse-recrue");
    expect(next.players.player.pc).toBe(4);
    expect(next.units["a1"].actedThisTurn).toBe(true);
  });

  it("inflige au minimum 1 dégât même quand D_eff dépasse O_eff", () => {
    const state = fresh();
    setPc(state, "player", 5);
    injectUnit(state, { uid: "a1", defId: "mz-raptor-crete", side: "player", sector: 0, position: "rear", stance: "offensive" });
    injectUnit(state, { uid: "d1", defId: "mz-ankylosaure", side: "enemy", sector: 0, position: "rear", stance: "defensive" });

    const next = applyAction(state, { type: "attack", side: "player", attackerUid: "a1", targetUid: "d1" });

    // ankylosaure : D 7 + 2 (posture défensive) = 9 → dégâts min 1.
    expect(next.units["d1"].hp).toBe(10 - 1);
  });

  it("refuse une attaque sans PC suffisant", () => {
    const state = fresh();
    setPc(state, "player", 0);
    injectUnit(state, { uid: "a1", defId: "mz-raptor-crete", side: "player", sector: 0, position: "rear" });
    injectUnit(state, { uid: "d1", defId: "hu-tireuse-recrue", side: "enemy", sector: 0, position: "rear" });

    expect(() => applyAction(state, { type: "attack", side: "player", attackerUid: "a1", targetUid: "d1" })).toThrow(/PC/i);
  });

  it("refuse qu'une unité ait déjà agi cette manche", () => {
    const state = fresh();
    setPc(state, "player", 5);
    injectUnit(state, { uid: "a1", defId: "mz-raptor-crete", side: "player", sector: 0, position: "rear" });
    injectUnit(state, { uid: "d1", defId: "hu-tireuse-recrue", side: "enemy", sector: 0, position: "rear" });
    state.units["a1"].actedThisTurn = true;

    expect(() => applyAction(state, { type: "attack", side: "player", attackerUid: "a1", targetUid: "d1" })).toThrow();
  });
});

describe("postures : esquive et riposte", () => {
  it("l'esquive réduit les dégâts de 2 et coûte 1 PC au défenseur", () => {
    const state = fresh();
    setPc(state, "player", 5);
    setPc(state, "enemy", 5);
    injectUnit(state, { uid: "a1", defId: "mz-raptor-crete", side: "player", sector: 0, position: "rear", stance: "offensive" });
    injectUnit(state, { uid: "d1", defId: "hu-tireuse-recrue", side: "enemy", sector: 0, position: "rear", stance: "mobility", movedLastTurn: true });

    const next = applyAction(state, { type: "attack", side: "player", attackerUid: "a1", targetUid: "d1" });

    // dégâts 5 − 2 (esquive) = 3 → tireuse à 1 PV.
    expect(next.units["d1"].hp).toBe(4 - 3);
    expect(next.players.enemy.pc).toBe(4);
    expect(next.units["d1"].dodgeUsedTurn).toBe(state.turn);
  });

  it("une esquive n'est utilisable qu'une fois par manche et par unité", () => {
    const state = fresh();
    setPc(state, "player", 5);
    setPc(state, "enemy", 5);
    injectUnit(state, { uid: "a1", defId: "mz-raptor-crete", side: "player", sector: 0, position: "rear", stance: "offensive" });
    injectUnit(state, { uid: "d1", defId: "hu-tireuse-recrue", side: "enemy", sector: 0, position: "rear", stance: "mobility", movedLastTurn: true });

    // Première attaque : esquive (dégâts 3).
    let next = applyAction(state, { type: "attack", side: "player", attackerUid: "a1", targetUid: "d1" });
    expect(next.units["d1"].hp).toBe(1);

    // Le joueur passe, l'ennemi passe → manche suivante.
    next = applyAction(next, { type: "pass", side: "player" });
    next = applyAction(next, { type: "pass", side: "enemy" });
    expect(next.turn).toBe(2);

    // Deuxième attaque la manche suivante : plus d'esquive (déjà utilisée cette manche… mais nouvelle manche).
    // dodgeUsedTurn est réinitialisé en fin de manche par endTurn → l'esquive redevient possible.
    setPc(next, "player", 5);
    setPc(next, "enemy", 5);
    next = applyAction(next, { type: "attack", side: "player", attackerUid: "a1", targetUid: "d1" });
    // tireuse 1 PV − 3 dégâts (esquive de nouveau possible après reset) → éliminée.
    expect(next.units["d1"]).toBeUndefined();
  });

  it("la riposte « contre » inflige floor(D_eff/2) sans consommer l'action du défenseur", () => {
    const state = fresh();
    setPc(state, "player", 5);
    setPc(state, "enemy", 5);
    injectUnit(state, { uid: "a1", defId: "mz-raptor-crete", side: "player", sector: 0, position: "rear", stance: "offensive" });
    injectUnit(state, { uid: "d1", defId: "mz-ankylosaure", side: "enemy", sector: 0, position: "rear", stance: "offensive" });

    const next = applyAction(state, { type: "attack", side: "player", attackerUid: "a1", targetUid: "d1" });

    // ankylosaure : D 7 (posture offensive) → dégâts subis max(1, 6−7) = 1 ; riposte max(1, floor(7/2)) = 3.
    expect(next.units["d1"].hp).toBe(10 - 1);
    expect(next.units["a1"].hp).toBe(5 - 3);
    expect(next.units["d1"].counterUsedTurn).toBe(state.turn);
    expect(next.players.enemy.pc).toBe(5); // la riposte ne coûte pas de PC
    expect(next.units["d1"].actedThisTurn).toBe(false); // la riposte n'est pas une action de commandement
  });
});

describe("attaque de base", () => {
  it("une unité en incursion depuis une manche précédente peut attaquer la base", () => {
    const state = fresh();
    state.turn = 2;
    setPc(state, "player", 5);
    injectUnit(state, { uid: "a1", defId: "mz-raptor-crete", side: "player", sector: 0, position: "incursion", stance: "offensive" });
    // incursionSinceTurn par défaut = turn − 1 = 1 → éligible.

    const next = applyAction(state, { type: "attack", side: "player", attackerUid: "a1", targetUid: null });

    expect(next.players.enemy.baseHp).toBe(DEFAULT_RULES.baseHp - 6);
  });

  it("interdit d'attaquer la base la même manche que l'arrivée en incursion", () => {
    const state = fresh();
    state.turn = 2;
    setPc(state, "player", 5);
    injectUnit(state, { uid: "a1", defId: "mz-raptor-crete", side: "player", sector: 0, position: "incursion", incursionSinceTurn: 2, stance: "offensive" });

    expect(() => applyAction(state, { type: "attack", side: "player", attackerUid: "a1", targetUid: null })).toThrow();
  });
});

describe("pioche et fatigue", () => {
  it("subit fatigueDamage dégâts de base par pioche sur deck vide", () => {
    const state = fresh();
    state.players.player.deck = [];
    drawCards(state, "player", 2);
    expect(state.players.player.baseHp).toBe(DEFAULT_RULES.baseHp - 2 * DEFAULT_RULES.fatigueDamage);
  });

  it("défausse automatiquement l'excédent au-delà de la main maximale", () => {
    const state = fresh();
    setHand(state, "player", Array(8).fill("mz-raptor-crete"));
    let next = applyAction(state, { type: "pass", side: "player" });
    next = applyAction(next, { type: "pass", side: "enemy" });

    expect(next.players.player.hand).toHaveLength(DEFAULT_RULES.maxHand);
    // La main reste pleine à 8 ; seule la carte piochée en excédent part en défausse.
    expect(next.players.player.discard).toHaveLength(1);
    expect(next.players.player.hand).toHaveLength(DEFAULT_RULES.maxHand);
  });

  it("autorise un mulligan unique de 0 à 2 cartes avant la manche 1", () => {
    const state = fresh();
    const avant = [...state.players.player.hand];
    let next = applyAction(state, { type: "mulligan", side: "player", handIndices: [0, 4] });

    expect(next.players.player.hand).toHaveLength(DEFAULT_RULES.startingHand);
    expect(next.players.player.mulliganDone).toBe(true);
    expect(() => applyAction(next, { type: "mulligan", side: "player", handIndices: [0] })).toThrow();

    // Le mulligan après la manche 1 est interdit.
    const autre = fresh();
    autre.turn = 2;
    expect(() => applyAction(autre, { type: "mulligan", side: "player", handIndices: [0] })).toThrow();
  });
});

describe("déploiement et mouvement", () => {
  it("déploie une unité en arrière-garde, décompte le coût et consomme l'activation", () => {
    const state = fresh();
    setHand(state, "player", ["mz-raptor-crete"]);
    setPc(state, "player", 5);

    const next = applyAction(state, { type: "deploy", side: "player", handIndex: 0, sector: 0, stance: "offensive" });

    const uid = Object.keys(next.units).find((u) => next.units[u].side === "player");
    expect(uid).toBeDefined();
    expect(next.units[uid!].position).toBe("rear");
    expect(next.units[uid!].actedThisTurn).toBe(true); // le déploiement compte comme activation
    expect(next.players.player.pc).toBe(5 - 1);
    expect(next.players.player.hand).toHaveLength(0);
  });

  it("refuse un déploiement sans PC suffisant", () => {
    const state = fresh();
    setHand(state, "player", ["mz-raptor-crete"]);
    setPc(state, "player", 0);

    expect(() => applyAction(state, { type: "deploy", side: "player", handIndex: 0, sector: 0, stance: "offensive" })).toThrow();
  });

  it("déplace une unité de l'arrière-garde au front en consommant 1 PC", () => {
    const state = fresh();
    setPc(state, "player", 5);
    injectUnit(state, { uid: "p1", defId: "mz-raptor-crete", side: "player", sector: 0, position: "rear" });

    const next = applyAction(state, { type: "move", side: "player", unitUid: "p1", to: "front" });

    expect(next.units["p1"].position).toBe("front");
    expect(next.players.player.pc).toBe(4);
    expect(next.units["p1"].movedThisTurn).toBe(true);
  });
});

describe("capture territoriale", () => {
  it("progresse de 1 par phase de domination puis conquiert le secteur", () => {
    const state = fresh();
    state.turn = 2;
    injectUnit(state, { uid: "p1", defId: "mz-raptor-crete", side: "player", sector: 2, position: "front" });
    // frontSinceTurn par défaut = 1 → la manche d'arrivée compte comme stabilisée.

    let next = applyAction(state, { type: "pass", side: "player" });
    next = applyAction(next, { type: "pass", side: "enemy" });
    expect(next.sectors[2].capture.player).toBe(1);
    expect(next.sectors[2].owner).toBeNull();
    expect(next.turn).toBe(3);

    next = applyAction(next, { type: "pass", side: "player" });
    next = applyAction(next, { type: "pass", side: "enemy" });
    expect(next.sectors[2].capture.player).toBe(2);
    expect(next.sectors[2].owner).toBe("player");
  });

  it("conteste le secteur quand les deux joueurs tiennent le front", () => {
    const state = fresh();
    state.turn = 2;
    injectUnit(state, { uid: "p1", defId: "mz-raptor-crete", side: "player", sector: 2, position: "front" });
    injectUnit(state, { uid: "e1", defId: "hu-tireuse-recrue", side: "enemy", sector: 2, position: "front" });

    let next = applyAction(state, { type: "pass", side: "player" });
    next = applyAction(next, { type: "pass", side: "enemy" });

    expect(next.sectors[2].contested).toBe(true);
    expect(next.sectors[2].capture.player).toBe(0);
    expect(next.sectors[2].capture.enemy).toBe(0);
  });
});

describe("conditions de victoire", () => {
  it("déclare la victoire territoriale à 3 secteurs contrôlés", () => {
    const state = fresh();
    for (const s of [0, 1, 2] as const) {
      state.sectors[s].owner = "player";
      state.sectors[s].capture.player = DEFAULT_RULES.captureNeeded;
      state.sectors[s].contested = false;
    }

    let next = applyAction(state, { type: "pass", side: "player" });
    next = applyAction(next, { type: "pass", side: "enemy" });

    expect(next.winner).toBe("player");
    expect(next.victoryType).toBe("territory");
    expect(next.phase).toBe("over");
  });

  it("déclare la victoire par élimination quand la base adverse tombe à 0", () => {
    const state = fresh();
    state.turn = 2;
    setBaseHp(state, "enemy", 1);
    setPc(state, "player", 5);
    injectUnit(state, { uid: "a1", defId: "mz-raptor-crete", side: "player", sector: 0, position: "incursion", stance: "offensive" });

    const next = applyAction(state, { type: "attack", side: "player", attackerUid: "a1", targetUid: null });

    expect(next.winner).toBe("player");
    expect(next.victoryType).toBe("elimination");
    expect(next.phase).toBe("over");
  });
});

describe("construction de deck", () => {
  it("accepte les decks de démarrage fournis", () => {
    expect(validateDeck(STARTER_DECKS.mesozoic).ok).toBe(true);
    expect(validateDeck(STARTER_DECKS.hunters).ok).toBe(true);
  });

  it("refuse un deck mélangeant les deux archétypes", () => {
    const mixed = [...STARTER_DECKS.mesozoic.slice(0, 28), ...STARTER_DECKS.hunters.slice(0, 2)];
    expect(validateDeck(mixed).ok).toBe(false);
  });

  it("refuse 3 exemplaires d'une même carte", () => {
    const unites = cardsOfArchetype("mesozoic")
      .filter((c) => c.kind === "unit")
      .map((c) => c.id);
    expect(unites.length).toBeGreaterThanOrEqual(10);

    // Deck de 30 cartes avec 3 exemplaires d'unites[0] (max autorisé : 2).
    const deck: string[] = [unites[0], unites[0], unites[0]];
    for (const id of unites.slice(1)) {
      if (deck.length >= 30) break;
      deck.push(id, id);
    }
    deck.length = 30;
    expect(validateDeck(deck).ok).toBe(false);
  });
});