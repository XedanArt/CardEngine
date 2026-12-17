import { getCard } from "../../game";
import type { CardKind } from "../../game";
import { useGameStore } from "../state/game.store";

const KIND_LABELS: Record<CardKind, string> = {
  unit: "Unité",
  equipment: "Équipement",
  tactic: "Tactique",
  support: "Soutien",
};

const KIND_STYLES: Record<CardKind, string> = {
  unit: "border-emerald-800",
  equipment: "border-sky-800",
  tactic: "border-purple-800",
  support: "border-amber-800",
};

export function Hand() {
  const game = useGameStore((s) => s.game);
  const selection = useGameStore((s) => s.selection);
  const selectHandCard = useGameStore((s) => s.selectHandCard);

  return (
    <div className="flex flex-col gap-1">
      {/* Main de l'adversaire : uniquement des dos + compte. */}
      <div className="flex items-center gap-1 px-2 pt-1">
        <span className="text-[10px] uppercase tracking-wide text-zinc-500">
          Main ennemie : {game.players.enemy.hand.length}
        </span>
        {game.players.enemy.hand.map((_, i) => (
          <div
            key={i}
            className="h-8 w-5 rounded-sm border border-zinc-700 bg-zinc-800"
            title="Carte ennemie (inconnue)"
          />
        ))}
      </div>

      {/* Main du joueur : cartes cliquables. */}
      <div className="flex flex-wrap gap-1.5 border-t border-zinc-800 p-2">
        {game.players.player.hand.map((defId, i) => {
          const def = getCard(defId);
          const isSelected = selection?.kind === "hand" && selection.index === i;
          const affordable = def.cost <= game.players.player.pc;
          return (
            <button
              key={`${defId}-${i}`}
              onClick={() => selectHandCard(i)}
              title={`${def.name} — ${KIND_LABELS[def.kind]} (${def.cost} PC)\n${def.text}`}
              className={`flex w-32 flex-col rounded border px-1.5 py-1 text-left transition ${
                KIND_STYLES[def.kind]
              } ${
                isSelected
                  ? "bg-indigo-950 ring-2 ring-indigo-400"
                  : "bg-zinc-800 hover:bg-zinc-700"
              } ${affordable ? "" : "opacity-50"}`}
            >
              <div className="flex items-center justify-between">
                <span className="truncate text-[11px] font-bold text-zinc-100">
                  {def.name}
                </span>
                <span className="ml-1 rounded bg-sky-950 px-1 text-[10px] font-bold text-sky-300">
                  {def.cost}
                </span>
              </div>
              <span className="text-[10px] text-zinc-500">
                {KIND_LABELS[def.kind]}
                {def.kind === "unit" && def.stats
                  ? ` — O${def.stats.off} D${def.stats.def} M${def.stats.mob} T${def.stats.tac} PV${def.stats.hp}`
                  : ""}
              </span>
            </button>
          );
        })}
        {game.players.player.hand.length === 0 && (
          <span className="p-2 text-xs text-zinc-600">Main vide</span>
        )}
      </div>
    </div>
  );
}