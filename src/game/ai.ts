import { GameState } from "./types"
import { getCardDef } from "./cards"
import { attack, canAttack, endTurn, playCard } from "./engine"

// ============================================================
// IA adverse — gloutonne (greedy) mais correcte.
//
// `aiStep` effectue UNE action à la fois (jouer 1 carte OU
// attaquer une fois). L'UI l'appelle en boucle avec un délai
// entre chaque pas : on voit l'IA "réfléchir" coup par coup.
//
// Quand plus rien à faire, elle renvoie l'état après fin de
// tour (le tour passe au joueur).
// ============================================================

export type AiStepResult = {
  state: GameState
  /** true si l'IA a terminé son tour (le joueur peut rejouer) */
  done: boolean
}

function spellTargetFor(state: GameState, defId: string): { kind: "hero" } | { kind: "minion"; uid: string } | undefined {
  const def = getCardDef(defId)
  const eff = def.effect
  if (!eff || eff.target === "none" || eff.target === "friendlyHero") return undefined

  const foeField = state.player.field
  if (eff.target === "enemyMinion" || eff.target === "anyMinion" || eff.target === "anyTarget") {
    if (foeField.length > 0) {
      // Cible le sbire joueur le plus menaçant que l'IA peut tuer, sinon le plus fort
      const killable = foeField.filter((m) => eff.kind === "damage" && eff.amount >= m.health)
      const pick =
        (killable.length > 0 ? killable : foeField).slice().sort((a, b) => b.attack - a.attack)[0]
      if (pick) return { kind: "minion", uid: pick.uid }
    }
  }
  if (eff.target === "anyTarget") return { kind: "hero" }
  return undefined
}

export function aiStep(state: GameState): AiStepResult {
  if (state.phase !== "playing" || state.active !== "enemy") {
    return { state, done: true }
  }

  // 1) Jouer la carte la plus chère possible (mana disponible)
  const hand = state.enemy.hand
  const affordable = hand
    .map((c) => ({ c, def: getCardDef(c.defId) }))
    .filter(({ def }) => def.cost <= state.enemy.mana)
    .sort((a, b) => b.def.cost - a.def.cost)

  for (const { c } of affordable) {
    const target = spellTargetFor(state, c.defId)
    const next = playCard(state, "enemy", c.uid, target)
    if (next !== state) return { state: next, done: false }
  }

  // 2) Attaquer avec chaque sbire prêt
  for (const m of state.enemy.field) {
    if (!m.canAttack || m.attacksUsed >= 1) continue

    const taunts = state.player.field.filter((t) => getCardDef(t.defId).keywords.includes("taunt"))
    if (taunts.length > 0) {
      // Doit attaquer un taunt : preferring tuer le plus gros
      const killable = taunts.filter((t) => m.attack >= t.health).sort((a, b) => b.attack - a.attack)
      const pick = killable[0] ?? taunts.slice().sort((a, b) => a.health - b.health)[0]
      const next = attack(state, "enemy", m.uid, { kind: "minion", uid: pick.uid })
      if (next !== state) return { state: next, done: false }
    } else {
      // Pas de taunt : aller au héros, sauf si un échange est très favorable
      const heroTarget = canAttack(state, "enemy", m.uid, { kind: "hero" })
      if (heroTarget) {
        const next = attack(state, "enemy", m.uid, { kind: "hero" })
        if (next !== state) return { state: next, done: false }
        continue
      }
      const anyMinion = state.player.field[0]
      if (anyMinion) {
        const next = attack(state, "enemy", m.uid, { kind: "minion", uid: anyMinion.uid })
        if (next !== state) return { state: next, done: false }
      }
    }
  }

  // 3) Plus rien à faire : fin de tour
  return { state: endTurn(state), done: true }
}