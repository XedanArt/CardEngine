import { create } from "zustand";
import {
  DEFAULT_RULES,
  applyAction,
  chooseEnemyAction,
  createGame,
  getCard,
} from "../../game";
import type {
  Archetype,
  GameAction,
  GameRules,
  GameState,
  Position,
  SectorIndex,
  Stance,
} from "../../game";

// ============================================================
// Pont Zustand <-> moteur de jeu.
// Le store ne contient AUCUNE règle : il appelle le moteur
// (applyAction), publie le nouvel état et affiche les erreurs
// du moteur. La sélection (carte/main, unité) est de l'UI.
// ============================================================

export type Selection =
  | { kind: "hand"; index: number }
  | { kind: "unit"; uid: string }
  | null;

/** Délai entre deux actions de l'IA (purement cosmétique — le moteur reste déterministe). */
const AI_STEP_MS = 450;

interface GameStore {
  game: GameState;
  rules: GameRules;
  selection: Selection;
  /** Posture choisie pour le prochain déploiement d'une carte unité. */
  deployStance: Stance;
  error: string | null;
  aiBusy: boolean;
  archetype: Archetype;

  setArchetype: (a: Archetype) => void;
  newGame: () => void;
  selectHandCard: (index: number) => void;
  clickOwnUnit: (uid: string) => void;
  clickEnemyUnit: (uid: string) => void;
  setDeployStance: (s: Stance) => void;
  deployTo: (sector: SectorIndex) => void;
  moveSelected: (to: Position) => void;
  attackSelected: (targetUid: string | null) => void;
  changeStance: (s: Stance) => void;
  playSelectedTactic: () => void;
  playSelectedSupport: (sector: SectorIndex) => void;
  passTurn: () => void;
  clearSelection: () => void;
}

function freshGame(archetype: Archetype): GameState {
  return createGame({
    seed: (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0,
    playerArchetype: archetype,
    rules: DEFAULT_RULES,
  });
}

export const useGameStore = create<GameStore>((set, get) => {
  /** Applique une action via le moteur ; capture les erreurs en message français. */
  function tryAct(action: GameAction): boolean {
    const { game, rules } = get();
    try {
      const next = applyAction(game, action, rules);
      set({ game: next, error: null });
      return true;
    } catch (e) {
      set({ error: e instanceof Error ? e.message : String(e) });
      return false;
    }
  }

  /** Boucle de l'IA : une action toutes les AI_STEP_MS, jusqu'à passer. */
  function runAiLoop() {
    set({ aiBusy: true });
    let failures = 0;
    const step = () => {
      const { game, rules } = get();
      if (game.winner) {
        set({ aiBusy: false, selection: null });
        return;
      }
      const action = chooseEnemyAction(game, rules);
      if (!action) {
        // L'IA a fini : elle passe, ce qui clôt la manche si le joueur a passé.
        const ok = tryAct({ type: "pass", side: "enemy" });
        if (ok) failures = 0;
        else failures += 1;
        if (failures < 2) {
          setTimeout(step, AI_STEP_MS);
          return;
        }
        set({ aiBusy: false, selection: null });
        return;
      }
      if (tryAct(action)) failures = 0;
      else failures += 1;
      if (failures < 3) setTimeout(step, AI_STEP_MS);
      else set({ aiBusy: false, selection: null });
    };
    setTimeout(step, AI_STEP_MS);
  }

  return {
    game: freshGame("mesozoic"),
    rules: DEFAULT_RULES,
    selection: null,
    deployStance: "offensive",
    error: null,
    aiBusy: false,
    archetype: "mesozoic",

    setArchetype: (a) => set({ archetype: a }),

    newGame: () => {
      set({
        game: freshGame(get().archetype),
        selection: null,
        error: null,
        aiBusy: false,
      });
    },

    selectHandCard: (index) => {
      const { selection, game } = get();
      if (selection?.kind === "hand" && selection.index === index) {
        set({ selection: null });
        return;
      }
      const defId = game.players.player.hand[index];
      if (defId) {
        const def = getCard(defId);
        if (def.kind === "unit") set({ deployStance: def.stance ?? "offensive" });
      }
      set({ selection: { kind: "hand", index } });
    },

    clickOwnUnit: (uid) => {
      const { selection } = get();
      // Une carte équipement sélectionnée en main s'attache à cette unité.
      if (selection?.kind === "hand") {
        const defId = get().game.players.player.hand[selection.index];
        if (defId && getCard(defId).kind === "equipment") {
          const ok = tryAct({
            type: "playEquipment",
            side: "player",
            handIndex: selection.index,
            targetUnitUid: uid,
          });
          if (ok) set({ selection: null });
          return;
        }
      }
      // Sinon : sélection / désélection de l'unité alliée.
      if (selection?.kind === "unit" && selection.uid === uid) set({ selection: null });
      else set({ selection: { kind: "unit", uid } });
    },

    clickEnemyUnit: (uid) => {
      const { selection } = get();
      if (selection?.kind === "unit") {
        // Attaque de l'unité sélectionnée sur cette cible (le moteur valide).
        tryAct({ type: "attack", side: "player", attackerUid: selection.uid, targetUid: uid });
        set({ selection: null });
      }
    },

    setDeployStance: (s) => set({ deployStance: s }),

    deployTo: (sector) => {
      const { selection } = get();
      if (selection?.kind !== "hand") return;
      const ok = tryAct({
        type: "deploy",
        side: "player",
        handIndex: selection.index,
        sector,
        stance: get().deployStance,
      });
      if (ok) set({ selection: null });
    },

    moveSelected: (to) => {
      const { selection } = get();
      if (selection?.kind !== "unit") return;
      const ok = tryAct({ type: "move", side: "player", unitUid: selection.uid, to });
      if (ok) set({ selection: null });
    },

    attackSelected: (targetUid) => {
      const { selection } = get();
      if (selection?.kind !== "unit") return;
      const ok = tryAct({
        type: "attack",
        side: "player",
        attackerUid: selection.uid,
        targetUid,
      });
      if (ok) set({ selection: null });
    },

    changeStance: (s) => {
      const { selection } = get();
      if (selection?.kind !== "unit") return;
      tryAct({ type: "stance", side: "player", unitUid: selection.uid, stance: s });
    },

    playSelectedTactic: () => {
      const { selection } = get();
      if (selection?.kind !== "hand") return;
      const ok = tryAct({
        type: "playTactic",
        side: "player",
        handIndex: selection.index,
      });
      if (ok) set({ selection: null });
    },

    playSelectedSupport: (sector) => {
      const { selection } = get();
      if (selection?.kind !== "hand") return;
      const ok = tryAct({
        type: "playSupport",
        side: "player",
        handIndex: selection.index,
        sector,
      });
      if (ok) set({ selection: null });
    },

    passTurn: () => {
      if (get().aiBusy) return;
      const ok = tryAct({ type: "pass", side: "player" });
      if (ok && !get().game.winner) runAiLoop();
    },

    clearSelection: () => set({ selection: null }),
  };
});