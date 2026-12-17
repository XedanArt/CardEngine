import { LogEntry } from "../../../game/types"
import { useEffect, useRef } from "react"

// ============================================================
// Journal de partie : chaque action y figure, auto-scroll.
// ============================================================

type Props = {
  log: LogEntry[]
}

function sideColor(side: LogEntry["side"]): string {
  if (side === "player") return "text-emerald-400"
  if (side === "enemy") return "text-red-400"
  return "text-slate-400"
}

function sideLabel(side: LogEntry["side"]): string {
  if (side === "player") return "Vous"
  if (side === "enemy") return "Adversaire"
  return "—"
}

export default function GameLog({ log }: Props) {
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [log.length])

  return (
    <div className="flex-1 min-h-0 overflow-y-auto text-[11px] leading-relaxed space-y-0.5 pr-1">
      {log.map((entry, i) => (
        <div key={i} className={sideColor(entry.side)}>
          <span className="text-slate-600 mr-1">T{entry.turn}</span>
          {entry.side !== "system" && (
            <span className="font-semibold mr-1">{sideLabel(entry.side)} :</span>
          )}
          {entry.text}
        </div>
      ))}
      <div ref={endRef} />
    </div>
  )
}