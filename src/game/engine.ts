import {
  CardDef,
  CardInstance,
  GameState,
  LogEntry,
  PlayerState,
  Side,
  SpellTarget,
} from "./types"
import { getCardDef } from "./cards"

// ============================================================
// Moteur de jeu — 100% pur, aucune dépendance React/DOM.
// Chaque fonction publique reçoit un GameState et renvoie un
// NOUVEAU GameState (ou l'identique si l'action est illégale).
// L'UI et l'IA n'ont qu'à appeler ces fonctions.
// ============================================================

let uidCounter = 0
const nextUid = () => `c${++uidCounter}`

// ---------- Helpers ----------

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Clone profond : le moteur mutate librement sa copie privée. */
function base(state: GameState): GameState {
  return structuredClone(state)
}

export function sideOf(s: GameState, side: Side): PlayerState {
  return side === "player" ? s.player : s.enemy
}

export function otherSide(side: Side): Side {
  return side === "player" ? "enemy" : "player"
}

function pushLog(s: GameState, side: Side | "system", text: string) {
  const entry: LogEntry = { turn: s.turn, side, text }
  s.log = [...s.log, entry].slice(-200)
}

function instantiate(defId: string): CardInstance {
  const def = getCardDef(defId)
  const isMinion = def.type === "minion"
  return {
    uid: nextUid(),
    defId,
    attack: isMinion ? def.attack ?? 0 : 0,
    health: isMinion ? def.health ?? 1 : 0,
    maxHealth: isMinion ? def.health ?? 1 : 0,
    canAttack: false,
    attacksUsed: 0,
  }
}

export function hasKeyword(inst: CardInstance, kw: string): boolean {
  return getCardDef(inst.defId).keywords.includes(kw as CardDef["keywords"][number])
}

// ---------- Création de partie ----------

export type CreateGameOptions = {
  playerHp?: number
  enemyHp?: number
  playerDeck?: string[]
  enemyDeck?: string[]
}

export function createGame(opts: CreateGameOptions = {}): GameState {
  const playerDeck = opts.playerDeck ?? []
  const enemyDeck = opts.enemyDeck ?? []
  const playerHp = opts.playerHp ?? 30
  const enemyHp = opts.enemyHp ?? 30

  const mkPlayer = (side: Side, name: string, hp: number, deckIds: string[]): PlayerState => ({
    side,
    hero: { name, health: hp, maxHealth: hp },
    deck: shuffle(deckIds.map(instantiate)),
    hand: [],
    field: [],
    graveyard: [],
    mana: 0,
    maxMana: 0,
    fatigue: 0,
  })

  const s: GameState = {
    player: mkPlayer("player", "Joueur", playerHp, playerDeck),
    enemy: mkPlayer("enemy", "Adversaire", enemyHp, enemyDeck),
    active: "player",
    turn: 1,
    phase: "playing",
    log: [],
  }
  pushLog(s, "system", "La partie commence.")
  // Main de départ : 3 cartes chacun
  for (let i = 0; i < 3; i++) {
    drawTopCard(s, "player")
    drawTopCard(s, "enemy")
  }
  return beginTurn(s)
}

// ---------- Tirage / pioche ----------

function drawTopCard(s: GameState, side: Side) {
  const p = sideOf(s, side)
  if (p.deck.length === 0) {
    // Fatigue : le puits est vide, le héros encaisse
    p.fatigue += 1
    p.hero.health -= p.fatigue
    pushLog(s, side, `Puits vide : fatigue (${p.fatigue} dégâts) !`)
    return
  }
  const card = p.deck.shift()!
  if (p.hand.length >= 10) {
    // Main pleine : la carte est brûlée
    p.graveyard.push(card)
    pushLog(s, side, `Main pleine : ${getCardDef(card.defId).name} est brûlée.`)
    return
  }
  p.hand.push(card)
}

// ---------- Tours ----------

/** Début du tour du camp actif : mana, ready des sbires, pioche. */
export function beginTurn(state: GameState): GameState {
  const s = base(state)
  if (s.phase !== "playing") return state

  const p = sideOf(s, s.active)
  p.maxMana = Math.min(10, p.maxMana + 1)
  p.mana = p.maxMana

  // Réveille les sbires du camp actif
  for (const m of p.field) {
    m.canAttack = m.attack > 0
    m.attacksUsed = 0
    m.rushOnly = false
  }

  drawTopCard(s, s.active)
  resolveDeaths(s)
  checkGameOver(s)
  return s
}

/** Fin du tour actif : passage à l'autre camp + début de son tour. */
export function endTurn(state: GameState): GameState {
  const s = base(state)
  if (s.phase !== "playing") return state
  pushLog(s, s.active, "passe le tour.")
  s.active = otherSide(s.active)
  if (s.active === "player") s.turn += 1
  return beginTurn(s)
}

// ---------- Jouer une carte ----------

/** La carte peut-elle être jouée maintenant ? (mana + cible disponible) */
export function canPlayCard(state: GameState, side: Side, inst: CardInstance | undefined): boolean {
  if (!inst) return false
  if (state.phase !== "playing" || state.active !== side) return false
  const def = getCardDef(inst.defId)
  const p = sideOf(state, side)
  if (p.mana < def.cost) return false
  if (def.type === "spell" && def.effect) {
    const needsMinionTarget = def.effect.target === "enemyMinion" || def.effect.target === "anyMinion"
    if (needsMinionTarget) {
      const foe = sideOf(state, otherSide(side))
      const own = sideOf(state, side)
      const pool = def.effect.target === "enemyMinion" ? foe.field : [...foe.field, ...own.field]
      if (pool.length === 0) return false
    }
  }
  return true
}

/**
 * Joue une carte de la main.
 * `targetUid` est requis pour les sorts ciblés (sbire ou héros selon l'effet).
 * Renvoie l'état inchangé si l'action est illégale.
 */
export function playCard(
  state: GameState,
  side: Side,
  uid: string,
  target?: { kind: "hero" } | { kind: "minion"; uid: string }
): GameState {
  if (!canPlayCard(state, side, sideOf(state, side).hand.find((c) => c.uid === uid)!)) return state

  const s = base(state)
  const p = sideOf(s, side)
  const idx = p.hand.findIndex((c) => c.uid === uid)
  if (idx === -1) return state

  const inst = p.hand[idx]
  const def = getCardDef(inst.defId)
  p.mana -= def.cost
  p.hand.splice(idx, 1)

  if (def.type === "minion") {
    inst.canAttack = def.keywords.includes("charge")
    if (def.keywords.includes("rush")) inst.rushOnly = true
    p.field.push(inst)
    pushLog(s, side, `invoque ${def.name}.`)
  } else if (def.effect) {
    const ok = applySpell(s, side, inst, def, target)
    if (!ok) return state // cible invalide : on annule tout
    p.graveyard.push(inst)
    pushLog(s, side, `lance ${def.name}.`)
  }

  resolveDeaths(s)
  checkGameOver(s)
  return s
}

function applySpell(
  s: GameState,
  side: Side,
  inst: CardInstance,
  def: CardDef,
  target?: { kind: "hero" } | { kind: "minion"; uid: string }
): boolean {
  const eff = def.effect!
  const me = sideOf(s, side)
  const foe = sideOf(s, otherSide(side))

  const resolveTarget = (spec: SpellTarget): { hero?: PlayerState; minion?: CardInstance } | null => {
    switch (spec) {
      case "enemyHero":
        return { hero: foe }
      case "friendlyHero":
        return { hero: me }
      case "enemyMinion": {
        if (!target || target.kind !== "minion") return null
        const m = foe.field.find((x) => x.uid === target.uid)
        return m ? { minion: m } : null
      }
      case "anyMinion": {
        if (!target || target.kind !== "minion") return null
        const m = [...foe.field, ...me.field].find((x) => x.uid === target.uid)
        return m ? { minion: m } : null
      }
      case "anyTarget": {
        if (!target) return null
        if (target.kind === "hero") return { hero: foe }
        const m = [...foe.field, ...me.field].find((x) => x.uid === target.uid)
        return m ? { minion: m } : null
      }
      case "none":
        return { hero: me }
    }
  }

  const resolved = resolveTarget(eff.target)
  if (!resolved) return false

  if (eff.kind === "damage") {
    if (resolved.hero) {
      resolved.hero.hero.health -= eff.amount
      pushLog(s, "system", `${def.name} inflige ${eff.amount} dégâts au héros ${resolved.hero.hero.name}.`)
    }
    if (resolved.minion) {
      resolved.minion.health -= eff.amount
    }
  } else {
    // heal
    if (resolved.hero) {
      resolved.hero.hero.health = Math.min(
        resolved.hero.hero.maxHealth,
        resolved.hero.hero.health + eff.amount
      )
    }
    if (resolved.minion) {
      resolved.minion.health = Math.min(resolved.minion.maxHealth, resolved.minion.health + eff.amount)
    }
  }
  return true
}

// ---------- Combat ----------

/** Le sbire peut-il attaquer la cible visée ? (règles : taunt, rush, 1 attaque/tour) */
export function canAttack(state: GameState, side: Side, attackerUid: string, target: { kind: "hero" } | { kind: "minion"; uid: string }): boolean {
  if (state.phase !== "playing" || state.active !== side) return false
  const me = sideOf(state, side)
  const foe = sideOf(state, otherSide(side))
  const attacker = me.field.find((m) => m.uid === attackerUid)
  if (!attacker || !attacker.canAttack || attacker.attacksUsed >= 1) return false
  if (attacker.rushOnly && target.kind === "hero") return false

  // Provocation : si des sbires ennemis ont taunt, seule une cible taunt est légale
  const taunts = foe.field.filter((m) => hasKeyword(m, "taunt"))
  if (taunts.length > 0) {
    if (target.kind === "hero") return false
    if (!taunts.some((t) => t.uid === target.uid)) return false
  }
  return true
}

/**
 * Résout une attaque sbire -> cible. Dégâts mutuels si ça frappe un sbire.
 * Renvoie l'état inchangé si l'attaque est illégale.
 */
export function attack(
  state: GameState,
  side: Side,
  attackerUid: string,
  target: { kind: "hero" } | { kind: "minion"; uid: string }
): GameState {
  if (!canAttack(state, side, attackerUid, target)) return state

  const s = base(state)
  const me = sideOf(s, side)
  const foe = sideOf(s, otherSide(side))
  const attacker = me.field.find((m) => m.uid === attackerUid)!
  const defName = getCardDef(attacker.defId).name

  if (target.kind === "hero") {
    foe.hero.health -= attacker.attack
    pushLog(s, side, `${defName} attaque le héros ${foe.hero.name} (${attacker.attack} dégâts).`)
  } else {
    const t = foe.field.find((m) => m.uid === target.uid)
    if (!t) return state
    t.health -= attacker.attack
    attacker.health -= t.attack // riposte
    pushLog(s, side, `${defName} attaque ${getCardDef(t.defId).name} (${attacker.attack}/${t.attack}).`)
  }

  attacker.attacksUsed += 1
  attacker.canAttack = false

  resolveDeaths(s)
  checkGameOver(s)
  return s
}

// ---------- Morts & fin de partie ----------

function resolveDeaths(s: GameState) {
  for (const side of ["player", "enemy"] as Side[]) {
    const p = sideOf(s, side)
    const dead = p.field.filter((m) => m.health <= 0)
    if (dead.length === 0) continue
    p.field = p.field.filter((m) => m.health > 0)
    for (const d of dead) {
      p.graveyard.push(d)
      pushLog(s, side, `${getCardDef(d.defId).name} meurt.`)
    }
  }
}

function checkGameOver(s: GameState) {
  if (s.phase !== "playing") return
  const pDead = s.player.hero.health <= 0
  const eDead = s.enemy.hero.health <= 0
  if (pDead && eDead) {
    s.phase = "playerWon" // les deux tombent : arbitraire, au suivant
    pushLog(s, "system", "Les deux héros tombent… match nul technique !")
  } else if (eDead) {
    s.phase = "playerWon"
    pushLog(s, "system", "Victoire du joueur !")
  } else if (pDead) {
    s.phase = "enemyWon"
    pushLog(s, "system", "Défaite…")
  }
}