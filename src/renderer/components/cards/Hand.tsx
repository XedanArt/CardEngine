import { CardInstance } from "../../../game/types"
import Card from "./Card"

// ============================================================
// Une main : cartes face visible (joueur) ou dos (adversaire).
// Composant "bête" : la logique de jouabilité vient du parent.
// ============================================================

type Props = {
  cards: CardInstance[]
  faceDown?: boolean
  selectedUid?: string | null
  canPlay?: (inst: CardInstance) => boolean
  onClick?: (uid: string) => void
}

function CardBack() {
  return (
    <div className="w-20 h-28 shrink-0 rounded-lg border-2 border-indigo-700 bg-gradient-to-br from-indigo-900 via-slate-800 to-indigo-950 shadow-md shadow-black/40 flex items-center justify-center">
      <div className="w-10 h-16 rounded-md border border-indigo-500/50 bg-indigo-800/40" />
    </div>
  )
}

export default function Hand({ cards, faceDown = false, selectedUid, canPlay, onClick }: Props) {
  if (faceDown) {
    return (
      <div className="flex items-end justify-center gap-1 px-4">
        {cards.map((c, i) => (
          <div key={c.uid} style={{ transform: `rotate(${(i - cards.length / 2) * 2}deg)` }}>
            <CardBack />
          </div>
        ))}
        {cards.length === 0 && <p className="text-xs text-slate-500 italic">Main vide</p>}
      </div>
    )
  }

  return (
    <div className="flex items-end justify-center gap-2 px-4 pt-2 pb-1">
      {cards.length === 0 && <p className="text-xs text-slate-500 italic">Main vide</p>}
      {cards.map((c) => (
        <Card
          key={c.uid}
          inst={c}
          playable={canPlay ? canPlay(c) : true}
          selected={c.uid === selectedUid}
          onClick={onClick ? () => onClick(c.uid) : undefined}
        />
      ))}
    </div>
  )
}