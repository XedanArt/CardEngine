// src/renderer/components/layout/Header.tsx
export default function Header() {
  return (
    <header className="h-14 bg-slate-800/80 backdrop-blur-md border-b border-slate-700 flex items-center justify-between px-6 shadow-md">
      <h1 className="text-xl font-bold tracking-wide text-slate-100">
        CardEngine
      </h1>

      <div className="flex items-center gap-4">
        <button className="px-3 py-1.5 rounded-md bg-slate-700 hover:bg-slate-600 transition">
          Settings
        </button>
      </div>
    </header>
  )
}
