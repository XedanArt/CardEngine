/**
 * Types purs du moteur « jeu de secteurs ».
 *
 * Principes :
 * - Aucune logique ici, uniquement des structures de données sérialisables.
 * - Le moteur doit être déterministe : un seed unique en entrée produit
 *   exactement la même partie.
 * - Les cartes sont des DONNÉES (jamais de fonctions dans les données).
 */

/* ------------------------------------------------------------------ */
/* Identités de base                                                   */
/* ------------------------------------------------------------------ */

export type Side = "player" | "enemy";

/** Les 5 secteurs du terrain, indexés 0..4, chacun avec un environnement. */
export type SectorIndex = 0 | 1 | 2 | 3 | 4;

export type Position = "rear" | "front" | "incursion";

export type Stance = "offensive" | "defensive" | "mobility" | "tactical";

export type Archetype = "mesozoic" | "hunters";

export type StatId = "off" | "def" | "mob" | "tac";

export type EnvId = "marsh" | "forest" | "plains" | "rocks" | "ruins";

export type Phase = "command" | "over";

export type Winner = Side | "draw";

export type VictoryType = "territory" | "elimination" | "draw";

/* ------------------------------------------------------------------ */
/* Capacités (déclaratives)                                             */
/* ------------------------------------------------------------------ */

/**
 * Effets jouables (cartes tactiques, déclenchés par capacités).
 * Tout est déclaratif : le moteur interprète, les données ne codent rien.
 */
export type EffectScope = "enemy" | "ally" | "enemyAll" | "allyAll" | "self";

export type EffectSpec =
  | { kind: "damage"; amount: number; target: "unit" | "base"; scope: EffectScope }
  | { kind: "buff"; stat: StatId; amount: number; scope: EffectScope }
  | { kind: "draw"; n: number }
  | { kind: "healBase"; amount: number };

/**
 * Mots-clés des unités. Chaque variante précise ses conditions ;
 * le moteur résout tout via `keywords.ts`, pas de cas codés par carte.
 */
export type Keyword =
  | { k: "percee" } // Percée immédiate : avance d'une position en éliminant le dernier défenseur
  | { k: "predation"; effect: EffectSpec } // déclenché après élimination d'une cible
  | { k: "meute"; stat: StatId; bonus: number; minAllies: number } // bonus si ≥ minAllies alliés compatibles dans le secteur
  | { k: "territorialite"; stat: StatId; bonus: number; max: number } // +bonus par manche en position, plafonné
  | { k: "instinct"; stat: StatId; bonus: number; condition: "solo-sector" | "own-front" } // bonus conditionnel au comportement
  | { k: "adaptation"; stat: StatId; amount: number; trigger: "wounded" | "kill" } // amélioration conditionnelle persistante
  | { k: "synchro"; stat: StatId; bonusPerAlly: number; max: number } // Chasseurs : coopération
  | { k: "marquage" } // marque la cible attaquée (+1 dégât subis)
  | { k: "reconnaissance" } // à l'arrivée sur le front : info (réserve pour effets futurs)
  | { k: "couverture"; stat: StatId; amount: number } // protège un allié adjacent (même secteur front)
  | { k: "contre" } // riposte : le défenseur inflige floor(D_eff/2) en retour
  | { k: "esquive"; bonus: number }; // améliore l'esquive de cette unité de `bonus`

/**
 * Attributs d'environnement : déterminent les interactions carte/terrain.
 * Les bonus environnementaux dépendent des attributs, pas de la faction.
 */
export type EnvTag =
  | "aquatique"
  | "lourd"
  | "petite"
  | "eclaireur"
  | "predateur"
  | "tireur"
  | "robuste"
  | "fortifie"
  | "tech";

/* ------------------------------------------------------------------ */
/* Définitions de cartes                                                 */
/* ------------------------------------------------------------------ */

export type CardKind = "unit" | "equipment" | "tactic" | "support";

export interface Stats {
  off: number;
  def: number;
  mob: number;
  tac: number;
  hp: number;
}

export interface CardDef {
  id: string;
  name: string;
  archetype: Archetype;
  kind: CardKind;
  /** Coût en PC (déploiement, jeu de tactique, attachement d'équipement...). */
  cost: number;
  text: string; // description lisible pour l'UI (français)

  // --- Unités ---
  stats?: Stats;
  stance?: Stance; // posture par défaut au déploiement
  tags?: EnvTag[]; // interactions avec les environnements
  keywords?: Keyword[];

  // --- Équipements (1 actif max par unité) ---
  equipStats?: Partial<Stats>; // bonus permanent tant qu'attaché
  equipKeywords?: Keyword[];

  // --- Tactiques ---
  effects?: EffectSpec[]; // effets immédiats, carte qui quitte le jeu

  // --- Soutiens (1 actif max par secteur) ---
  supportStat?: StatId;
  supportBonus?: number; // bonus appliqué aux unités du front de ce secteur

  unique?: boolean; // max 1 exemplaire en deck
}

/* ------------------------------------------------------------------ */
/* État de partie                                                        */
/* ------------------------------------------------------------------ */

export interface UnitInstance {
  uid: string;
  defId: string;
  side: Side;
  sector: SectorIndex;
  position: Position;
  hp: number;
  maxHp: number;
  stance: Stance;
  /** A déjà agi (commandement) cette manche ? Une seule action par manche. */
  actedThisTurn: boolean;
  /** A bougé pendant la manche courante (pour l'esquive « manche précédente »). */
  movedThisTurn: boolean;
  /** A bougé pendant la manche précédente. */
  movedLastTurn: boolean;
  /** Manche d'arrivée sur le terrain (0 = pas encore en jeu). */
  arrivedTurn: number;
  /** Manche d'arrivée au front (0 = jamais). La manche d'arrivée ne compte pas. */
  frontSinceTurn: number;
  /** Manche d'arrivée en incursion (0 = jamais). Pas d'attaque de base la manche d'arrivée. */
  incursionSinceTurn: number;
  /** defId de l'équipement actif attaché, ou null. */
  equipment: string | null;
  /** Manche où cette unité a esquivé (posture mobilité ; 1/manche/unité). */
  dodgeUsedTurn: number;
  /** Manche où cette unité a riposté (mot-clé Contre ; 1/manche/unité). */
  counterUsedTurn: number;
  /** Marqué par une capacité de marquage : subit +1 dégât. */
  marked: boolean;
  /** Adaptations persistantes (mot-clé Adaptation). */
  adaptations: Partial<Record<StatId, number>>;
  /** Modification de stats permanente issue d'effets (Prédation, tactiques...). */
  statMods: Partial<Record<StatId, number>>;
}

export interface SectorState {
  index: SectorIndex;
  env: EnvId;
  /** Propriétaire officiel du secteur conquis, ou null. Ne change pas par abandon. */
  owner: Side | null;
  /** Progression de capture par côté, 0..2. */
  capture: Record<Side, number>;
  /** Contesté à la fin de la dernière domination (les deux côtés ont une unité opérationnelle au front). */
  contested: boolean;
  /** Soutien actif (1 max par secteur). */
  support: { side: Side; defId: string } | null;
}

export interface PlayerState {
  side: Side;
  baseHp: number;
  pc: number;
  deck: string[]; // defIds
  hand: string[]; // defIds
  discard: string[]; // defIds (défausse visible, ne recycle pas)
  passed: boolean; // passe définitif pour la manche
  mulliganDone: boolean;
}

export interface LogEntry {
  turn: number;
  phase: Phase;
  side: Side | null;
  text: string;
}

export interface GameState {
  seed: number;
  rngState: number; // état du PRNG porté par l'état (déterminisme + sauvegarde)
  nextUid: number; // compteur déterministe d'instances d'unités
  turn: number; // manche courante, commence à 1
  phase: Phase;
  /** Côté inaugural de la manche (altern à chaque manche). */
  inaugural: Side;
  players: Record<Side, PlayerState>;
  sectors: SectorState[];
  units: Record<string, UnitInstance>;
  log: LogEntry[];
  winner: Winner | null;
  victoryType: VictoryType | null;
}

/* ------------------------------------------------------------------ */
/* Actions de jeu (union fermée)                                         */
/* ------------------------------------------------------------------ */

export type GameAction =
  | { type: "mulligan"; side: Side; handIndices: number[] } // remplace 0..2 cartes, une seule fois, avant la manche 1
  | { type: "deploy"; side: Side; handIndex: number; sector: SectorIndex; stance: Stance }
  | { type: "move"; side: Side; unitUid: string; to: Position }
  | { type: "attack"; side: Side; attackerUid: string; targetUid: string | null } // null = base adverse
  | { type: "stance"; side: Side; unitUid: string; stance: Stance }
  | { type: "playTactic"; side: Side; handIndex: number; targetUid?: string }
  | { type: "playEquipment"; side: Side; handIndex: number; targetUnitUid: string }
  | { type: "playSupport"; side: Side; handIndex: number; sector: SectorIndex }
  | { type: "pass"; side: Side };