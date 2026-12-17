// ============================================================
// Types du moteur de jeu — AUCUNE dépendance React/I/O.
// Tout est donnée plate : le moteur est un ensemble de
// transformations pures GameState -> GameState.
// ============================================================

// ---------- Cartes (définitions) ----------

export type CardType = "minion" | "spell"

/** Mots-clés de cartes (style Hearthstone/Magic) */
export type Keyword =
  | "charge" // peut attaquer le tour où elle est invoquée
  | "rush"   // peut attaquer immédiatement, mais uniquement les sbires
  | "taunt"  // les sbires ennemis doivent l'attaquer en premier

/** Effet d'un sort, décrit en données (pas de fonction : sérialisable) */
export type SpellEffect = {
  kind: "damage" | "heal"
  amount: number
  target: SpellTarget
}

export type SpellTarget =
  | "enemyHero"
  | "friendlyHero"
  | "enemyMinion"   // cible obligatoire : un sbire ennemi
  | "anyMinion"      // cible obligatoire : n'importe quel sbire
  | "anyTarget"       // cible obligatoire : sbire OU héros
  | "none"

export type CardDef = {
  defId: string
  name: string
  type: CardType
  cost: number
  /** sbire uniquement */
  attack?: number
  /** sbire uniquement */
  health?: number
  keywords: Keyword[]
  /** sort uniquement */
  effect?: SpellEffect
  description: string
}

// ---------- Parties (runtime) ----------

/** Une carte telle qu'elle existe dans une partie en cours */
export type CardInstance = {
  uid: string
  defId: string
  /** sbire : attaque courante (peut être buffée) */
  attack: number
  /** sbire : pv courants */
  health: number
  /** sbire : pv max (pour les soins / affichages) */
  maxHealth: number
  /** sbire : peut attaquer ce tour-ci */
  canAttack: boolean
  /** nombre d'attaques utilisées ce tour (1 max comme Hearthstone) */
  attacksUsed: number
  /** rush : ne peut attaquer que des sbires ce tour */
  rushOnly?: boolean
}

export type Side = "player" | "enemy"

export type Hero = {
  name: string
  health: number
  maxHealth: number
}

export type PlayerState = {
  side: Side
  hero: Hero
  deck: CardInstance[]
  hand: CardInstance[]
  field: CardInstance[]
  graveyard: CardInstance[]
  mana: number
  maxMana: number
  /** dégâts de fatigue cumulés (puits vide) */
  fatigue: number
}

export type GamePhase = "playing" | "playerWon" | "enemyWon"

export type LogEntry = {
  turn: number
  side: Side | "system"
  text: string
}

export type GameState = {
  player: PlayerState
  enemy: PlayerState
  /** camp dont c'est le tour */
  active: Side
  /** numéro de tour (incrémenté à chaque retour au joueur) */
  turn: number
  phase: GamePhase
  log: LogEntry[]
}