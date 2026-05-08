export type Card = {
  id: string
  name: string
  cost: number
  damage: number
  description: string
}

export type PlayerState = {
  deck: Card[]
  hand: Card[]
  health: number
}

export type GameState = {
  player: PlayerState
  enemy: PlayerState
  turn: "player" | "enemy"
  log: string[]
}
