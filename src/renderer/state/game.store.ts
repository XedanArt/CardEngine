import { create } from "zustand"
import { Card, GameState } from "../game/types"
import { drawCard, playCard, endTurn } from "../game/engine"

const initialDeck: Card[] = [
  { id: "c1", name: "Fireball", cost: 1, damage: 3, description: "Deal 3 damage" },
  { id: "c2", name: "Slash", cost: 1, damage: 2, description: "Deal 2 damage" },
  { id: "c3", name: "Punch", cost: 0, damage: 1, description: "Deal 1 damage" },
]

const initialState: GameState = {
  player: { deck: [...initialDeck], hand: [], health: 20 },
  enemy: { deck: [...initialDeck], hand: [], health: 20 },
  turn: "player",
  log: [],
}

export const useGameStore = create<{
  state: GameState
  draw: () => void
  play: (card: Card) => void
  endTurn: () => void
}>((set, get) => ({
  state: initialState,

  draw: () => {
    const { state } = get()
    const { deck, hand } = drawCard(state.player.deck, state.player.hand)

    set({
      state: {
        ...state,
        player: { ...state.player, deck, hand },
      },
    })
  },

  play: (card) => {
    const { state } = get()
    const newState = playCard(state, card, true)
    set({ state: newState })
  },

  endTurn: () => {
    const { state } = get()
    const newState = endTurn(state)
    set({ state: newState })
  },
}))
