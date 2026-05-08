// src/renderer/components/layout/Layout.tsx
import Header from "./Header"
import Sidebar from "./Sidebar"
import Board from "./Board"

export default function Layout() {
  return (
    <div className="h-screen w-screen flex flex-col bg-gray-900 text-gray-100">
      {/* Header */}
      <header className="h-16 flex items-center px-6 border-b border-gray-800 bg-gray-850">
        <h1 className="text-xl font-semibold tracking-wide">CardEngine</h1>
      </header>

      {/* Main layout */}
      <div className="flex flex-1 overflow-hidden">
        
        {/* Left Sidebar */}
        <aside className="w-64 border-r border-gray-800 bg-gray-850 p-4 overflow-y-auto">
          <h2 className="text-lg font-medium mb-4">Decks</h2>
          <p className="text-gray-400">Contenu à venir…</p>
        </aside>

        {/* Board */}
        <main className="flex-1 p-6 overflow-y-auto">
          <div className="w-full h-full rounded-lg bg-gray-800 border border-gray-700 p-6">
            <h2 className="text-lg font-medium mb-4">Plateau de jeu</h2>
            <p className="text-gray-400">Contenu à venir…</p>
          </div>
        </main>

        {/* Right Sidebar */}
        <aside className="w-64 border-l border-gray-800 bg-gray-850 p-4 overflow-y-auto">
          <h2 className="text-lg font-medium mb-4">Infos</h2>
          <p className="text-gray-400">Contenu à venir…</p>
        </aside>

      </div>
    </div>
  )
}
