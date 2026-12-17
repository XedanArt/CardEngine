import { CardInstance } from "../../../game/types"
import { getCardDef } from "../../../game/cards"
import { hasKeyword } from "../../../game/engine"

// ============================================================
// Un sbire posé sur le board (rangée joueur ou adversaire).
// ============================================================

type Props = {
  inst: CardInstance
  /** peut attaquer ce tour (côté joueur) */
  canAct?: boolean
  selected?: boolean
  /** cible légale de survol/sélection (côté ennemi) */
  targetable?: boolean
  onClick?: () => void
}

export default function Minion({ inst, canAct = false, selected = false, targetable = false, onClick }: Props) {
  const def = getCardDef(inst.defId)
  const taunt = hasKeyword(inst, "taunt")
  const hurt = inst.health < inst.maxHealth

  return (
    <button
      onClick={onClick}
      className={[
        "relative w-28 h-36 shrink-0 rounded-lg border-2 text-left transition-all duration-150",
        "bg-gradient-to-b from-slate-700 to-slate-800 border-slate-600",
        taunt ? "border-slate-400 bg-gradient-to-b from-slate-600 to-slate-900" : "",
        canAct ? "cursor-pointer hover:-translate-y-1 hover:border-emerald-400" : "cursor-default",
        selected ? "ring-2 ring-amber-400 -translate-y-1 border-amber-400" : "",
        targetable ? "cursor-crosshair ring-2 ring-red-500 animate-pulse" : "",
      ].join(" ")}
      title={def.description}
    >
      <div className="p-1.5 h-full flex flex-col">
        <div className="text-[11px] font-semibold leading-tight text-slate-100 truncate">
          {def.name}
        </div>
        {taunt && (
          <div className="text-[9px] uppercase tracking-wide text-slate-400">Provocation</div>
        )}
        <div className="flex-1" />
        <div className="flex items-end justify-between">
          <span className="text-sm font-bold text-amber-300">{inst.attack}</span>
          <span className={["text-sm font-bold", hurt ? "text-red-400" : "text-red-300"].join(" ")}>
            {inst.health}
          </span>
        </div>
      </div>
    </button>
  )
}