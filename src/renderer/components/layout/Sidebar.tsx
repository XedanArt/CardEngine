// src/renderer/components/layout/Sidebar.tsx
type Props = {
  position: "left" | "right"
}

export default function Sidebar({ position }: Props) {
  return (
    <aside
      className={`w-72 bg-slate-800/80 backdrop-blur-md border-slate-700 p-4 flex flex-col
      ${position === "left" ? "border-r" : "border-l"}`}
    >
      <h2 className="text-lg font-semibold mb-3 capitalize text-slate-200">
        {position} panel
      </h2>

      <div className="flex-1 overflow-auto bg-slate-900/40 rounded-lg p-3 border border-slate-700">
        <p className="text-sm text-slate-400">Contenu à venir…</p>
      </div>
    </aside>
  )
}
