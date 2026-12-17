import { ActionPanel } from "./components/ActionPanel";
import { Board } from "./components/Board";
import { Hand } from "./components/Hand";
import { InfoSidebar } from "./components/InfoSidebar";
import { TopBar } from "./components/TopBar";

/**
 * Layout global :
 * - TopBar en haut (manche, vainqueur, actions globales).
 * - Sidebar gauche = joueur, colonne centrale = terrain, sidebar droite = ennemi.
 * - Colonne centrale : main ennemie (dos) en haut, board central,
 *   panneau d'actions contextuel, main du joueur en bas.
 */
export default function App() {
  return (
    <div className="flex h-screen flex-col bg-zinc-950 text-zinc-100">
      <TopBar />
      <div className="flex min-h-0 flex-1">
        <InfoSidebar side="player" />
        <main className="flex min-w-0 flex-1 flex-col">
          <Board />
          <ActionPanel />
          <Hand />
        </main>
        <InfoSidebar side="enemy" />
      </div>
    </div>
  );
}