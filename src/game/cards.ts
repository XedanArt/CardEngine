import { CardDef } from "./types"

// ============================================================
// Base de cartes — le set de départ du jeu.
// Ajouter une carte ici suffit : le moteur et l'UI la
// comprendront automatiquement.
// ============================================================

export const CARD_DB: Record<string, CardDef> = {}

function def(d: CardDef) {
  CARD_DB[d.defId] = d
  return d
}

// ---------- Sbires ----------

def({
  defId: "apprenti",
  name: "Apprenti arcane",
  type: "minion",
  cost: 1,
  attack: 1,
  health: 3,
  keywords: [],
  description: "Un débutant prometteur.",
})

def({
  defId: "louve",
  name: "Louve rugissante",
  type: "minion",
  cost: 2,
  attack: 3,
  health: 1,
  keywords: ["charge"],
  description: "Fracas — elle peut attaquer immédiatement.",
})

def({
  defId: "garde",
  name: "Garde du corps",
  type: "minion",
  cost: 2,
  attack: 1,
  health: 5,
  keywords: ["taunt"],
  description: "Provocation — les sbires ennemis doivent l'attaquer.",
})

def({
  defId: "brule_gueule",
  name: "Brûle-gueule",
  type: "minion",
  cost: 3,
  attack: 4,
  health: 2,
  keywords: [],
  description: "Pyromane peu regardant sur sa cible.",
})

def({
  defId: "golem",
  name: "Golem de pierre",
  type: "minion",
  cost: 4,
  attack: 3,
  health: 6,
  keywords: ["taunt"],
  description: "Provocation. Un mur de pierre vivant.",
})

def({
  defId: "dragonnet",
  name: "Dragonnet",
  type: "minion",
  cost: 5,
  attack: 5,
  health: 4,
  keywords: ["rush"],
  description: "Rush — il peut frapper un sbire dès son invocation.",
})

def({
  defId: "champion",
  name: "Champion solaire",
  type: "minion",
  cost: 6,
  attack: 6,
  health: 6,
  keywords: [],
  description: "Une brute impeccablement taillée.",
})

def({
  defId: "tyranno",
  name: "Tyranosaure",
  type: "minion",
  cost: 7,
  attack: 8,
  health: 8,
  keywords: ["taunt"],
  description: "Provocation. Le roi des géants.",
})

// ---------- Sorts ----------

def({
  defId: "eclair",
  name: "Éclair",
  type: "spell",
  cost: 1,
  keywords: [],
  effect: { kind: "damage", amount: 3, target: "anyTarget" },
  description: "Inflige 3 dégâts à une cible.",
})

def({
  defId: "boule_de_feu",
  name: "Boule de feu",
  type: "spell",
  cost: 4,
  keywords: [],
  effect: { kind: "damage", amount: 6, target: "anyTarget" },
  description: "Inflige 6 dégâts à une cible.",
})

def({
  defId: "soin",
  name: "Soin mineur",
  type: "spell",
  cost: 2,
  keywords: [],
  effect: { kind: "heal", amount: 5, target: "friendlyHero" },
  description: "Rend 5 PV à votre héros.",
})

def({
  defId: "beneediction",
  name: "Bénédiction",
  type: "spell",
  cost: 3,
  keywords: [],
  effect: { kind: "heal", amount: 4, target: "anyMinion" },
  description: "Rend 4 PV à un sbire.",
})

// ---------- Decks de départ ----------

export function getCardDef(defId: string): CardDef {
  const d = CARD_DB[defId]
  if (!d) throw new Error(`Carte inconnue : ${defId}`)
  return d
}

/** Deck de départ : 20 cartes, 2 camps identiques pour l'instant */
export function starterDeck(): string[] {
  const ids = [
    "apprenti", "apprenti",
    "louve", "louve",
    "garde", "garde",
    "brule_gueule", "brule_gueule",
    "eclair", "eclair",
    "golem", "golem",
    "dragonnet", "dragonnet",
    "champion",
    "boule_de_feu",
    "soin",
    "beneediction",
    "tyranno",
  ]
  return ids
}