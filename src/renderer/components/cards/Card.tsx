import { CardInstance } from "../../../game/types"
import { getCardDef } from "../../../game/cards"

// ============================================================
// Carte dans la main (ou cimetière) : visuelle, interactive.
// ============================================================

type Props = {
  inst: CardInstance
  playable?: boolean
  selected?: boolean
  onClick?: () => void
}

export default function Card({ inst, playable = true, selected = false, onClick }: Props) {
  const def = getCardDef(inst.defId)
  const isMinion = def.type === "minion"

  return (
    <button
      onClick={onClick}
      className={[
        "relative w-36 h-52 shrink-0 rounded-xl border text-left transition-all duration-150",
        "bg-gradient-to-b from-slate-700 to-slate-800 border-slate-600",
        playable ? "hover:-translate-y-3 hover:shadow-xl hover:shadow-black/50 cursor-pointer" : "opacity-45 grayscale cursor-not-allowed",
        selected ? "-translate-y-3 ring-2 ring-amber-400 shadow-xl shadow-amber-500/20" : "",
      ].join(" ")}
    >
      {/* Coût de mana */}
      <span className="absolute -top-2 -left-2 w-8 h-8 rounded-full bg-blue-600 border-2 border-blue-300 flex items-center justify-center text-sm font-bold text-white shadow">
        {def.cost}
      </span>

      <div className="p-2 pt-3 h-full flex flex-col">
        <div className="text-[13px] font-semibold leading-tight text-slate-100 truncate">
          {def.name}
        </div>
        <div className="text-[10px] uppercase tracking-wide text-slate-400 mt-0.5">
          {isMinion ? "Sbire" : "Sort"}
          {def.keywords.length > 0 && (
            <span className="text-slate-500"> · {def.keywords.join(", ")}</span>
          )}
        </div>

        {/* Zone "art" : dégradé selon le type */}
        <div
          className={[
            "my-1.5 flex-1 rounded-md border border-slate-600/60",
            isMinion
              ? "bg-gradient-to-br from-emerald-900/60 to-slate-900"
              : "bg-gradient-to-br from-indigo-900/60 to-slate-900",
          ].join(" ")}
        />

        <div className="text-[10px] leading-snug text-slate-300 line-clamp-3 min-h-[2.4em]">
          {def.description}
        </div>

        {/* Stats du sbire */}
        {isMinion && (
          <>
            <span className="absolute -bottom-2 -left-2 w-8 h-8 rounded-full bg-amber-600 border-2 border-amber-300 flex items-center justify-center text-sm font-bold text-white shadow">
              {inst.attack}
            </span>
            <span className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-red-700 border-2 border-red-300 flex items-center justify-center text-sm font-bold text-white shadow">
              {inst.health}
            </span>
          </>
        )}
      </div>
    </button>
  )
}