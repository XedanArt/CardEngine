import { ActionPanel } from "./components/ActionPanel";
import { Board } from "./components/Board";
import { EnemyHand } from "./components/EnemyHand";
import { Hand } from "./components/Hand";
import { InfoSidebar } from "./components/InfoSidebar";
import { TopBar } from "./components/TopBar";

/**
 * Table de duel symétrique :
 * - TopBar en haut (manche, vainqueur, actions globales).
 * - Sidebar gauche = joueur, sidebar droite = ennemi.
 * - Colonne centrale, de haut en bas (on « avance » vers le centre) :
 *   1. main adverse (dos de cartes)
 *   2. board ennemi : arrière-garde → front → incursion
 *   3. bandeau central : les 5 secteurs (propriétaire, capture, contestation)
 *   4. board joueur en miroir : incursion → front → arrière-garde
 *   5. panneau d'actions contextuel
 *   6. main du joueur
 */
export default function App() {
  return (
    <div className="flex h-screen flex-col bg-zinc-950 text-zinc-100">
      <TopBar />
      <div className="flex min-h-0 flex-1">
        <InfoSidebar side="player" />
        <main className="flex min-h-0 min-w-0 flex-1 flex-col">
          <EnemyHand />
          <Board />
          <ActionPanel />
          <Hand />
        </main>
        <InfoSidebar side="enemy" />
      </div>
    </div>
  );
}