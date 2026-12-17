import { useGameStore } from "../../state/game.store"

// ============================================================
// Indicateur de tour + bouton « Fin du tour ».
// ============================================================

export default function TurnIndicator() {
  const active = useGameStore((s) => s.game.active)
  const turn = useGameStore((s) => s.game.turn)
  const phase = useGameStore((s) => s.game.phase)
  const aiBusy = useGameStore((s) => s.aiBusy)
  const endTurn = useGameStore((s) => s.endPlayerTurn)

  const yourTurn = phase === "playing" && active === "player" && !aiBusy

  return (
    <div className="flex items-center gap-4">
      <div className="text-xs text-slate-400">
        Tour <span className="text-slate-200 font-semibold">{turn}</span>
        {" — "}
        {phase !== "playing" ? (
          <span className="font-semibold text-slate-200">Partie terminée</span>
        ) : yourTurn ? (
          <span className="font-semibold text-emerald-400">À vous de jouer</span>
        ) : (
          <span className="font-semibold text-red-400">Tour de l'adversaire…</span>
        )}
      </div>
      <button
        onClick={endTurn}
        disabled={!yourTurn}
        className={[
          "px-4 py-1.5 rounded-full text-sm font-semibold transition-all",
          yourTurn
            ? "bg-amber-500 hover:bg-amber-400 text-slate-900 shadow-lg shadow-amber-500/30 cursor-pointer"
            : "bg-slate-800 text-slate-500 cursor-not-allowed",
        ].join(" ")}
      >
        Fin du tour
      </button>
    </div>
  )
}