import { useGameStore } from "../../state/game.store"

// ============================================================
// Barre supérieure : titre, indicateur de tour, nouvelle partie.
// ============================================================

export default function Header() {
  const phase = useGameStore((s) => s.game.phase)
  const newGame = useGameStore((s) => s.newGame)

  return (
    <header className="h-12 flex items-center justify-between px-4 border-b border-slate-800 bg-zinc-950">
      <h1 className="text-sm font-bold tracking-widest text-slate-300 uppercase">
        Card<span className="text-amber-400">Engine</span>
      </h1>
      <button
        onClick={newGame}
        className="px-3 py-1 rounded-md text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer"
      >
        Nouvelle partie
      </button>
    </header>
  )
}