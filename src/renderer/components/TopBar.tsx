import { useGameStore } from "../state/game.store";
import type { Archetype } from "../../game";

const ARCHETYPE_LABELS: Record<Archetype, string> = {
  mesozoic: "Mésozoïque",
  hunters: "Chasseurs",
};

export function TopBar() {
  const game = useGameStore((s) => s.game);
  const error = useGameStore((s) => s.error);
  const aiBusy = useGameStore((s) => s.aiBusy);
  const archetype = useGameStore((s) => s.archetype);
  const passTurn = useGameStore((s) => s.passTurn);
  const newGame = useGameStore((s) => s.newGame);
  const setArchetype = useGameStore((s) => s.setArchetype);
  const clearSelection = useGameStore((s) => s.clearSelection);

  return (
    <header className="flex items-center gap-3 border-b border-zinc-800 bg-zinc-900 px-3 py-2">
      <h1 className="text-sm font-bold tracking-wide text-zinc-100">
        CardEngine — Duel de secteurs
      </h1>
      <span className="rounded bg-zinc-800 px-2 py-0.5 text-xs text-zinc-300">
        Manche {game.turn}
      </span>
      <span className="text-xs text-zinc-400">
        Inaugure : {game.inaugural === "player" ? "vous" : "l'adversaire"}
      </span>

      {game.winner && (
        <span
          className={
            "rounded px-2 py-0.5 text-xs font-bold " +
            (game.winner === "player"
              ? "bg-emerald-900 text-emerald-200"
              : game.winner === "enemy"
                ? "bg-red-900 text-red-200"
                : "bg-zinc-700 text-zinc-200")
          }
        >
          {game.winner === "player"
            ? `Victoire — ${game.victoryType === "territory" ? "territoriale" : "par élimination"}`
            : game.winner === "enemy"
              ? `Défaite — ${game.victoryType === "territory" ? "territoriale" : "par élimination"}`
              : "Partie nulle"}
        </span>
      )}

      <div className="ml-auto flex items-center gap-2">
        {error && (
          <button
            onClick={clearSelection}
            title="Cliquez pour fermer"
            className="max-w-md truncate rounded bg-red-950 px-2 py-1 text-xs text-red-300 hover:bg-red-900"
          >
            ⚠ {error}
          </button>
        )}
        <select
          value={archetype}
          onChange={(e) => setArchetype(e.target.value as Archetype)}
          className="rounded bg-zinc-800 px-2 py-1 text-xs text-zinc-200"
          title="Archétype pour la prochaine partie"
        >
          {(Object.keys(ARCHETYPE_LABELS) as Archetype[]).map((a) => (
            <option key={a} value={a}>
              {ARCHETYPE_LABELS[a]}
            </option>
          ))}
        </select>
        <button
          onClick={passTurn}
          disabled={!!game.winner || aiBusy}
          className="rounded bg-indigo-700 px-3 py-1 text-xs font-bold text-white hover:bg-indigo-600 disabled:opacity-40"
        >
          Fin de manche
        </button>
        <button
          onClick={newGame}
          className="rounded bg-zinc-700 px-3 py-1 text-xs font-bold text-zinc-100 hover:bg-zinc-600"
        >
          Nouvelle partie
        </button>
      </div>
    </header>
  );
}