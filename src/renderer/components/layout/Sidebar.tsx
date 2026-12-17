import { useMemo } from "react"
import { useGameStore } from "../../state/game.store"
import { getCardDef } from "../../../game/cards"
import { canAttack } from "../../../game/engine"
import { CardInstance } from "../../../game/types"

// ============================================================
// Panneau latéral d'un camp : héros (PV + mana), pile de deck,
// cimetière (agrégé), compteur de main.
// Côté joueur = gauche ; côté adversaire = droite.
// ============================================================

type Props = {
  side: "player" | "enemy"
}

function ManaPips({ mana, maxMana }: { mana: number; maxMana: number }) {
  return (
    <div className="flex items-center gap-1">
      {Array.from({ length: maxMana }, (_, i) => (
        <span
          key={i}
          className={[
            "w-3 h-3 rounded-full border",
            i < mana ? "bg-blue-500 border-blue-300" : "bg-slate-800 border-slate-600",
          ].join(" ")}
        />
      ))}
      <span className="ml-1 text-xs text-slate-400">
        {mana}/{maxMana}
      </span>
    </div>
  )
}

function HeroBanner({ side }: Props) {
  const game = useGameStore((s) => s.game)
  const clickEnemyHero = useGameStore((s) => s.clickEnemyHero)
  const selectedAttackerUid = useGameStore((s) => s.selectedAttackerUid)
  const selectedHandUid = useGameStore((s) => s.selectedHandUid)

  const p = side === "player" ? game.player : game.enemy
  const heroClickable = side === "enemy" && (
    (selectedAttackerUid !== null && canAttack(game, "player", selectedAttackerUid, { kind: "hero" })) ||
    (() => {
      if (!selectedHandUid) return false
      const inst = game.player.hand.find((c: CardInstance) => c.uid === selectedHandUid)
      const def = inst ? getCardDef(inst.defId) : null
      return !!def?.effect && (def.effect.target === "enemyHero" || def.effect.target === "anyTarget")
    })()
  )

  const hpPct = Math.max(0, (p.hero.health / p.hero.maxHealth) * 100)

  return (
    <button
      onClick={side === "enemy" ? clickEnemyHero : undefined}
      disabled={!heroClickable}
      className={[
        "w-full rounded-lg border p-3 text-left transition-all",
        heroClickable
          ? "border-red-500 bg-red-950/40 ring-2 ring-red-500 animate-pulse cursor-crosshair"
          : "border-slate-700 bg-slate-900/60",
      ].join(" ")}
    >
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-slate-100">{p.hero.name}</span>
        <span className={["text-lg font-bold", p.hero.health <= 10 ? "text-red-400" : "text-slate-200"].join(" ")}>
          {p.hero.health} PV
        </span>
      </div>
      <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
        <div
          className={["h-full transition-all duration-300", hpPct > 50 ? "bg-emerald-500" : hpPct > 25 ? "bg-amber-500" : "bg-red-500"].join(" ")}
          style={{ width: `${hpPct}%` }}
        />
      </div>
      <div className="mt-2">
        <ManaPips mana={p.mana} maxMana={p.maxMana} />
      </div>
      {p.fatigue > 0 && (
        <div className="mt-1 text-[10px] text-red-400">Fatigue : {p.fatigue} dégâts cumulés</div>
      )}
    </button>
  )
}

function GraveyardList({ side }: Props) {
  const game = useGameStore((s) => s.game)
  const p = side === "player" ? game.player : game.enemy

  const aggregated = useMemo(() => {
    const counts = new Map<string, number>()
    for (const c of p.graveyard) counts.set(c.defId, (counts.get(c.defId) ?? 0) + 1)
    return [...counts.entries()]
  }, [p.graveyard])

  return (
    <div className="flex-1 min-h-0 overflow-y-auto space-y-0.5 text-[11px] text-slate-400">
      {aggregated.length === 0 && <p className="italic text-slate-600">Vide</p>}
      {aggregated.map(([defId, n]) => (
        <div key={defId} className="flex justify-between">
          <span className="truncate">{getCardDef(defId).name}</span>
          <span className="text-slate-500">×{n}</span>
        </div>
      ))}
    </div>
  )
}

export default function SidePanel({ side }: Props) {
  const game = useGameStore((s) => s.game)
  const p = side === "player" ? game.player : game.enemy
  const isPlayer = side === "player"

  return (
    <aside
      className={[
        "h-full flex flex-col gap-3 p-3 bg-zinc-900/80",
        isPlayer ? "border-r" : "border-l",
        "border-slate-800",
      ].join(" ")}
    >
      <h2 className="text-xs uppercase tracking-widest text-slate-500 font-semibold">
        {isPlayer ? "Vous" : "Adversaire"}
      </h2>

      <HeroBanner side={side} />

      {/* Pile de deck + compteur de main */}
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-lg border border-slate-700 bg-slate-900/60 p-2 text-center">
          <div className="text-lg font-bold text-slate-200">{p.deck.length}</div>
          <div className="text-[10px] uppercase tracking-wide text-slate-500">Deck</div>
        </div>
        <div className="rounded-lg border border-slate-700 bg-slate-900/60 p-2 text-center">
          <div className="text-lg font-bold text-slate-200">{p.hand.length}</div>
          <div className="text-[10px] uppercase tracking-wide text-slate-500">Main</div>
        </div>
      </div>

      {/* Cimetière */}
      <div className="flex-1 min-h-0 flex flex-col rounded-lg border border-slate-700 bg-slate-900/60 p-2">
        <div className="text-[10px] uppercase tracking-wide text-slate-500 mb-1">
          Cimetière ({p.graveyard.length})
        </div>
        <GraveyardList side={side} />
      </div>
    </aside>
  )
}