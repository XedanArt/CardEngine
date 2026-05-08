import { Card, GameState } from "./types"

export function drawCard(deck: Card[], hand: Card[]): { deck: Card[]; hand: Card[] } {
  if (deck.length === 0) return { deck, hand }

  const [card, ...rest] = deck
  return {
    deck: rest,
    hand: [...hand, card],
  }
}

export function playCard(
  state: GameState,
  card: Card,
  isPlayer: boolean
): GameState {
  const attacker = isPlayer ? state.player : state.enemy
  const defender = isPlayer ? state.enemy : state.player

  // Retirer la carte de la main
  const newHand = attacker.hand.filter((c) => c.id !== card.id)

  // Appliquer les dégâts
  const newHealth = defender.health - card.damage

  return {
    ...state,
    player: isPlayer
      ? { ...attacker, hand: newHand }
      : { ...defender, health: newHealth },
    enemy: isPlayer
      ? { ...defender, health: newHealth }
      : { ...attacker, hand: newHand },
    log: [...state.log, `${isPlayer ? "Player" : "Enemy"} played ${card.name}`],
  }
}

export function endTurn(state: GameState): GameState {
  return {
    ...state,
    turn: state.turn === "player" ? "enemy" : "player",
  }
}
