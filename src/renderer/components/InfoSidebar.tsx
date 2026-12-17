import { getCard } from "../../game";
import type { Side } from "../../game";
import { useGameStore } from "../state/game.store";

/**
 * Panneau d'information d'un côté : base, PC, deck, défausse, main.
 * Utilisé dans la sidebar gauche (joueur) et droite (ennemi).
 */
export function InfoSidebar({ side }: { side: Side }) {
  const game = useGameStore((s) => s.game);
  const p = game.players[side];
  const isPlayer = side === "player";

  // Défausse groupée par carte (nom × n).
  const discardCounts = new Map<string, number>();
  for (const id of p.discard) {
    discardCounts.set(id, (discardCounts.get(id) ?? 0) + 1);
  }
  const discardEntries = [...discardCounts.entries()].sort(
    (a, b) => b[1] - a[1],
  );

  return (
    <aside className="flex w-44 flex-col gap-2 overflow-y-auto border-zinc-800 bg-zinc-900 p-2 first:border-r last:border-l">
      <h2 className="text-xs font-bold uppercase tracking-wide text-zinc-300">
        {isPlayer ? "Vous" : "Adversaire (IA)"}
      </h2>

      <div className="rounded bg-zinc-800 p-2">
        <div className="flex items-center justify-between text-xs text-zinc-400">
          <span>Base PV</span>
          <span className="text-lg font-bold text-emerald-400">{p.baseHp}</span>
        </div>
        <div className="mt-1 flex items-center justify-between text-xs text-zinc-400">
          <span>Points de commande</span>
          <span className="text-lg font-bold text-sky-400">{p.pc}</span>
        </div>
      </div>

      <div className="rounded bg-zinc-800 p-2 text-xs text-zinc-400">
        <div className="flex justify-between">
          <span>Deck</span>
          <span className="font-bold text-zinc-200">{p.deck.length}</span>
        </div>
        <div className="flex justify-between">
          <span>Main</span>
          <span className="font-bold text-zinc-200">{p.hand.length}</span>
        </div>
        <div className="flex justify-between">
          <span>Défausse</span>
          <span className="font-bold text-zinc-200">{p.discard.length}</span>
        </div>
        {p.passed && <div className="mt-1 text-amber-400">A passé la manche</div>}
      </div>

      {discardEntries.length > 0 && (
        <div className="rounded bg-zinc-800 p-2">
          <div className="mb-1 text-[10px] font-bold uppercase text-zinc-500">
            Défausse (détail)
          </div>
          <ul className="space-y-0.5">
            {discardEntries.map(([id, n]) => (
              <li key={id} className="flex justify-between text-[11px] text-zinc-400">
                <span className="truncate">{getCard(id).name}</span>
                <span>×{n}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </aside>
  );
}