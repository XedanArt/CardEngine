import { create } from "zustand"
import { CardInstance, GameState } from "../../game/types"
import { getCardDef, starterDeck } from "../../game/cards"
import {
  attack,
  canAttack,
  canPlayCard,
  createGame,
  endTurn,
  playCard,
} from "../../game/engine"
import { aiStep } from "../../game/ai"

// ============================================================
// Pont Zustand <-> moteur de jeu.
// Le store ne contient AUCUNE règle : il appelle le moteur,
// puis publie le nouvel état. La sélection (carte cliquée,
// attaquant, cible en attente) est de l'état d'UI, d'ici.
// ============================================================

type PendingTarget =
  | { kind: "spell"; uid: string }        // sort en main attendant une cible
  | null

type GameStore = {
  game: GameState
  /** carte de la main sélectionnée (sbire prêt à jouer / sort ciblé) */
  selectedHandUid: string | null
  /** sbire allié sélectionné comme attaquant */
  selectedAttackerUid: string | null
  /** l'IA est en train de jouer : UI verrouillée */
  aiBusy: boolean

  newGame: () => void
  clickHandCard: (uid: string) => void
  clickOwnMinion: (uid: string) => void
  clickEnemyMinion: (uid: string) => void
  clickEnemyHero: () => void
  endPlayerTurn: () => void
}

const AI_STEP_DELAY_MS = 650

function freshGame(): GameState {
  return createGame({ playerDeck: starterDeck(), enemyDeck: starterDeck() })
}

export const useGameStore = create<GameStore>((set, get) => {
  /** Boucle d'animation du tour de l'IA : un pas toutes les AI_STEP_DELAY_MS. */
  function runAiLoop() {
    const timer = setTimeout(() => {
      const { game, aiBusy } = get()
      if (!aiBusy) return
      if (game.phase !== "playing" || game.active !== "enemy") {
        set({ aiBusy: false })
        return
      }
      const { state: next, done } = aiStep(game)
      set({ game: next })
      if (done || next.phase !== "playing") {
        set({ aiBusy: false })
      } else {
        runAiLoop()
      }
    }, AI_STEP_DELAY_MS)
    void timer
  }

  function playerEndTurn() {
    const { game, aiBusy } = get()
    if (aiBusy || game.phase !== "playing" || game.active !== "player") return
    // Fin du tour joueur -> le moteur démarre le tour de l'IA
    set({
      game: endTurn(game),
      selectedHandUid: null,
      selectedAttackerUid: null,
      aiBusy: true,
    })
    runAiLoop()
  }

  return {
    game: freshGame(),
    selectedHandUid: null,
    selectedAttackerUid: null,
    aiBusy: false,

    newGame: () =>
      set({
        game: freshGame(),
        selectedHandUid: null,
        selectedAttackerUid: null,
        aiBusy: false,
      }),

    clickHandCard: (uid) => {
      const { game, aiBusy } = get()
      if (aiBusy || game.phase !== "playing" || game.active !== "player") return
      const inst = game.player.hand.find((c: CardInstance) => c.uid === uid)
      if (!inst || !canPlayCard(game, "player", inst)) return

      const def = getCardDef(inst.defId)
      const needsTarget =
        def.type === "spell" &&
        def.effect &&
        (def.effect.target === "enemyMinion" ||
          def.effect.target === "anyMinion" ||
          def.effect.target === "anyTarget")

      if (!needsTarget) {
        // Sbire ou sort non ciblé : joué immédiatement
        set({
          game: playCard(game, "player", uid),
          selectedHandUid: null,
          selectedAttackerUid: null,
        })
        return
      }
      // Sort ciblé : 1er clic sélectionne, le suivant choisit la cible
      set({ selectedHandUid: uid, selectedAttackerUid: null })
    },

    clickOwnMinion: (uid) => {
      const { game, aiBusy } = get()
      if (aiBusy || game.phase !== "playing" || game.active !== "player") return
      const m = game.player.field.find((x) => x.uid === uid)
      if (!m || !m.canAttack) return
      set({
        selectedAttackerUid: get().selectedAttackerUid === uid ? null : uid,
        selectedHandUid: null,
      })
    },

    clickEnemyMinion: (uid) => {
      const { game, aiBusy, selectedHandUid, selectedAttackerUid } = get()
      if (aiBusy || game.phase !== "playing" || game.active !== "player") return

      // Un sort ciblé attend une cible sbire ?
      if (selectedHandUid) {
        const next = playCard(game, "player", selectedHandUid, { kind: "minion", uid })
        if (next !== game) {
          set({ game: next, selectedHandUid: null, selectedAttackerUid: null })
        }
        return
      }
      // Un attaquant est sélectionné ?
      if (selectedAttackerUid) {
        const next = attack(game, "player", selectedAttackerUid, { kind: "minion", uid })
        if (next !== game) {
          set({ game: next, selectedAttackerUid: null })
        }
      }
    },

    clickEnemyHero: () => {
      const { game, aiBusy, selectedHandUid, selectedAttackerUid } = get()
      if (aiBusy || game.phase !== "playing" || game.active !== "player") return

      if (selectedHandUid) {
        const inst = game.player.hand.find((c) => c.uid === selectedHandUid)
        const def = inst ? getCardDef(inst.defId) : null
        // Le sort autorise-t-il le héros comme cible ?
        const heroLegal =
          def?.effect &&
          (def.effect.target === "enemyHero" || def.effect.target === "anyTarget")
        if (heroLegal) {
          const next = playCard(game, "player", selectedHandUid, { kind: "hero" })
          if (next !== game) {
            set({ game: next, selectedHandUid: null, selectedAttackerUid: null })
          }
        }
        return
      }
      if (selectedAttackerUid) {
        const next = attack(game, "player", selectedAttackerUid, { kind: "hero" })
        if (next !== game) set({ game: next, selectedAttackerUid: null })
      }
    },

    endPlayerTurn: playerEndTurn,
  }
})