import { useGameStore } from "../../state/game.store"
import { canPlayCard } from "../../../game/engine"
import Header from "./Header"
import SidePanel from "./Sidebar"
import Board from "./Board"
import Hand from "../cards/Hand"
import TurnIndicator from "../game/TurnIndicator"
import GameLog from "../game/GameLog"

// ============================================================
// Mise en page générale :
//   [ sidebar joueur | board central | sidebar adversaire + log ]
//   Colonne centrale : main adverse (dos) / board / main joueur.
// ============================================================

function GameOverOverlay() {
  const phase = useGameStore((s) => s.game.phase)
  const newGame = useGameStore((s) => s.newGame)
  if (phase === "playing") return null

  const won = phase === "playerWon"
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="rounded-2xl border border-slate-700 bg-zinc-900 p-8 text-center shadow-2xl">
        <h2 className={["text-3xl font-bold mb-2", won ? "text-emerald-400" : "text-red-400"].join(" ")}>
          {won ? "Victoire !" : "Défaite…"}
        </h2>
        <p className="text-sm text-slate-400 mb-6">
          {won ? "L'adversaire est tombé." : "Votre héros est mort."}
        </p>
        <button
          onClick={newGame}
          className="px-6 py-2 rounded-full bg-amber-500 hover:bg-amber-400 text-slate-900 font-semibold transition cursor-pointer"
        >
          Rejouer
        </button>
      </div>
    </div>
  )
}

export default function Layout() {
  const game = useGameStore((s) => s.game)
  const selectedHandUid = useGameStore((s) => s.selectedHandUid)
  const clickHandCard = useGameStore((s) => s.clickHandCard)

  return (
    <div className="relative h-screen w-screen grid grid-rows-[3rem_1fr] bg-zinc-950 text-zinc-100 select-none overflow-hidden">
      <Header />

      <div className="grid grid-cols-[17rem_1fr_17rem] min-h-0">
        {/* Sidebar gauche : le joueur */}
        <SidePanel side="player" />

        {/* Colonne centrale */}
        <main className="flex flex-col min-h-0">
          {/* Main adverse (dos de cartes) */}
          <div className="py-2">
            <Hand cards={game.enemy.hand} faceDown />
          </div>

          {/* Board central */}
          <Board />

          {/* Indicateur de tour */}
          <div className="flex items-center justify-center py-1.5 border-t border-slate-800 bg-zinc-950/80">
            <TurnIndicator />
          </div>

          {/* Main du joueur */}
          <div className="bg-zinc-950/80">
            <Hand
              cards={game.player.hand}
              selectedUid={selectedHandUid}
              canPlay={(inst) => canPlayCard(game, "player", inst)}
              onClick={clickHandCard}
            />
          </div>
        </main>

        {/* Sidebar droite : adversaire + journal */}
        <div className="flex flex-col min-h-0 border-l border-slate-800">
          <SidePanel side="enemy" />
          <div className="flex-none h-56 flex flex-col gap-1 p-3 bg-zinc-900/80 border-t border-slate-800">
            <h2 className="text-xs uppercase tracking-widest text-slate-500 font-semibold">
              Journal
            </h2>
            <GameLog log={game.log} />
          </div>
        </div>
      </div>

      <GameOverOverlay />
    </div>
  )
}