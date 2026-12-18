import { useGameStore } from "../state/game.store";

/**
 * Main de l'adversaire, affichée en haut de la table :
 * uniquement des dos de cartes + le compte (jamais de révélation).
 */
export function EnemyHand() {
  const game = useGameStore((s) => s.game);
  return (
    <div className="flex shrink-0 items-center gap-1 border-b border-zinc-800 bg-zinc-900/40 px-2 py-1">
      <span className="mr-1 text-[10px] uppercase tracking-wide text-red-400/80">
        Main ennemie : {game.players.enemy.hand.length}
      </span>
      <div className="flex items-center gap-1">
        {game.players.enemy.hand.map((_, i) => (
          <div
            key={i}
            className="h-9 w-6 rounded-sm border border-red-900/60 bg-zinc-800"
            title="Carte ennemie (inconnue)"
          />
        ))}
        {game.players.enemy.hand.length === 0 && (
          <span className="text-xs text-zinc-600">vide</span>
        )}
      </div>
      <span className="ml-auto text-[10px] text-zinc-500">
        PC ennemis : <span className="font-bold text-sky-300">{game.players.enemy.pc}</span>
      </span>
    </div>
  );
}