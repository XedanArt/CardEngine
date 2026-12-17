/**
 * Paramètres expérimentaux 🧪 du jeu.
 *
 * Tout ce qui est ajustable après tests vit ici. Le moteur ne contient
 * AUCUN chiffre codé en dur : il lit ce fichier.
 *
 * Convention de doc : 🔧 = règle établie (cahier des charges),
 *                     🧪 = paramètre expérimental ajustable.
 */

import type { EnvId, EnvTag } from "./types";

export interface GameRules {
  /* --- Base et victoire 🔧 --- */
  /** 🔧 PV de chaque base. */
  baseHp: number;
  /** 🔧 Nombre de secteurs complètement conquis (non contestés) pour victoire territoriale. */
  victorySectors: number;
  /** 🔧 Nombre total de secteurs. */
  sectorCount: number;

  /* --- Économie de manche 🧪 --- */
  /** 🔧 Points de commandement renouvelés chaque manche (non conservés). */
  pcPerTurn: number;
  /** 🔧 Coûts d'action. */
  costMove: number; // déplacement : 1 PC 🔧
  costAttack: number; // attaque : 1 PC 🔧
  costStance: number; // changement de posture : 1 PC 🔧
  costDodge: number; // esquive déclarée : 1 PC 🔧

  /* --- Main et pioche 🔧/🧪 --- */
  /** 🔧 Main maximale ; au-delà, défausse en fin de préparation. */
  maxHand: number;
  /** 🔧 Main de départ. */
  startingHand: number;
  /** 🧪 Dégâts subis par la base quand le deck est épuisé (fatigue). */
  fatigueDamage: number;
  /** 🔧 Cartes remplaçables au mulligan. */
  mulliganMax: number;

  /* --- Territoire 🧪 --- */
  /** 🔧 Progression de capture nécessaire pour conquérir un secteur. */
  captureNeeded: number;
  /** 🔧 Capacités par position, PAR joueur et par secteur. */
  capacityRear: number; // 2 🔧
  capacityFront: number; // 2 🔧
  capacityIncursion: number; // 1 🔧

  /* --- Combat --- */
  /** 🔧 Bonus de posture (offensive/défensive/tactique : +2 effectif). */
  stanceBonus: number;
  /** 🧪 Esquive valide : réduction des dégâts. */
  dodgeReduction: number; // -2 🔧
  /** 🧪 Dégâts marqués : +1 dégât subis par une unité marquée. */
  markedDamageBonus: number; // +1 🧪
  /** 🔧 Une attaque valide inflige au minimum ce dégât (sauf immunité explicite). */
  minAttackDamage: number; // 1 🔧

  /* --- Posture mobilité : conditions d'esquive --- */
  /** 🔧 L'esquive exige d'avoir bougé la manche précédente (ou une capacité). */
  dodgeRequiresMovement: boolean;
  /** 🔧 Une esquive par manche et par unité. */
  dodgePerTurn: number;
}

export const DEFAULT_RULES: GameRules = {
  baseHp: 30,
  victorySectors: 3,
  sectorCount: 5,

  pcPerTurn: 5,
  costMove: 1,
  costAttack: 1,
  costStance: 1,
  costDodge: 1,

  maxHand: 8,
  startingHand: 5,
  fatigueDamage: 2,
  mulliganMax: 2,

  captureNeeded: 2,
  capacityRear: 2,
  capacityFront: 2,
  capacityIncursion: 1,

  stanceBonus: 2,
  dodgeReduction: 2,
  markedDamageBonus: 1,
  minAttackDamage: 1,

  dodgeRequiresMovement: true,
  dodgePerTurn: 1,
};

/* ------------------------------------------------------------------ */
/* Environnements des secteurs 🧪 (ordre fixe du terrain)                 */
/* ------------------------------------------------------------------ */

export interface EnvDef {
  id: EnvId;
  name: string;
  /** Tag d'attribut favorable → +bonusStat au bonus. */
  buffTag: EnvTag;
  buffStat: "off" | "def" | "mob" | "tac";
  buffAmount: number;
  /** Tag pénalisé (malus) — optionnel. */
  debuffTag?: EnvTag;
  debuffStat?: "off" | "def" | "mob" | "tac";
  debuffAmount?: number;
}

/**
 * Les bonus dépendent des ATTRIBUTS des cartes, pas de la faction.
 * Un même attribut peut être favorable d'un côté et pénalisant ailleurs.
 */
export const ENVIRONMENTS: EnvDef[] = [
  { id: "marsh", name: "Marécage", buffTag: "aquatique", buffStat: "def", buffAmount: 2, debuffTag: "lourd", debuffStat: "mob", debuffAmount: 2 },
  { id: "forest", name: "Forêt dense", buffTag: "petite", buffStat: "mob", buffAmount: 2, debuffTag: "lourd", debuffStat: "off", debuffAmount: 1 },
  { id: "plains", name: "Plaine ouverte", buffTag: "predateur", buffStat: "off", buffAmount: 2, debuffTag: "petite", debuffStat: "def", debuffAmount: 1 },
  { id: "rocks", name: "Zone rocheuse", buffTag: "robuste", buffStat: "def", buffAmount: 2, debuffTag: "petite", debuffStat: "mob", debuffAmount: 1 },
  { id: "ruins", name: "Ruines technologiques", buffTag: "tech", buffStat: "tac", buffAmount: 2, debuffTag: "predateur", debuffStat: "mob", debuffAmount: 1 },
];