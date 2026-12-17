import { useGameStore } from "../../state/game.store"
import { canAttack } from "../../../game/engine"
import { CardInstance } from "../../../game/types"
import Minion from "../cards/Minion"

// ============================================================
// Board central : rangée adverse (haut), diviseur avec
// l'indicateur de tour, rangée du joueur (bas).
// ============================================================

function EnemyFieldRow() {
  const game = useGameStore((s) => s.game)
  const selectedAttackerUid = useGameStore((s) => s.selectedAttackerUid)
  const selectedHandUid = useGameStore((s) => s.selectedHandUid)
  const clickEnemyMinion = useGameStore((s) => s.clickEnemyMinion)

  return (
    <div className="flex items-center justify-center gap-2 min-h-[9.5rem]">
      {game.enemy.field.length === 0 && (
        <p className="text-xs text-slate-600 italic">Aucun sbire adverse</p>
      )}
      {game.enemy.field.map((m: CardInstance) => {
        const attackLegal =
          selectedAttackerUid !== null && canAttack(game, "player", selectedAttackerUid, { kind: "minion", uid: m.uid })
        const spellLegal = selectedHandUid !== null
        return (
          <Minion
            key={m.uid}
            inst={m}
            targetable={spellLegal || attackLegal}
            onClick={() => clickEnemyMinion(m.uid)}
          />
        )
      })}
    </div>
  )
}

function PlayerFieldRow() {
  const game = useGameStore((s) => s.game)
  const selectedAttackerUid = useGameStore((s) => s.selectedAttackerUid)
  const clickOwnMinion = useGameStore((s) => s.clickOwnMinion)

  return (
    <div className="flex items-center justify-center gap-2 min-h-[9.5rem]">
      {game.player.field.length === 0 && (
        <p className="text-xs text-slate-600 italic">Aucun sbire en jeu</p>
      )}
      {game.player.field.map((m: CardInstance) => (
        <Minion
          key={m.uid}
          inst={m}
          canAct={m.canAttack && m.attacksUsed < 1}
          selected={m.uid === selectedAttackerUid}
          onClick={() => clickOwnMinion(m.uid)}
        />
      ))}
    </div>
  )
}

export default function Board() {
  return (
    <div className="flex-1 min-h-0 flex flex-col bg-gradient-to-b from-slate-900 via-slate-850 to-slate-900">
      {/* Champ adverse */}
      <div className="flex-1 flex items-center justify-center py-2">
        <EnemyFieldRow />
      </div>

      {/* Diviseur central */}
      <div className="flex items-center justify-between px-6 py-1.5 border-y border-slate-700/60 bg-zinc-950/60" />

      {/* Champ joueur */}
      <div className="flex-1 flex items-center justify-center py-2">
        <PlayerFieldRow />
      </div>
    </div>
  )
}