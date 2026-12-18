import { ENVIRONMENTS, allUnitsOfSide, canDeploy, capacityFor } from "../../game";
import type { Position, SectorIndex, Side } from "../../game";
import { useGameStore } from "../state/game.store";
import { UnitTile } from "./UnitTile";

const POS_LABELS: Record<Position, string> = {
  rear: "Arrière-garde",
  front: "Front",
  incursion: "Incursion",
};

/**
 * Cellule d'une zone (une position d'un secteur).
 * La zone arrière du joueur est cliquable pour le déploiement.
 */
function Zone({
  side,
  sector,
  position,
}: {
  side: Side;
  sector: SectorIndex;
  position: Position;
}) {
  const game = useGameStore((s) => s.game);
  const rules = useGameStore((s) => s.rules);
  const selection = useGameStore((s) => s.selection);
  const deployTo = useGameStore((s) => s.deployTo);

  const units = allUnitsOfSide(game, side).filter(
    (u) => u.sector === sector && u.position === position,
  );
  const cap = capacityFor(rules, position);

  const isPlayerRear = side === "player" && position === "rear";
  const handIsUnit =
    selection?.kind === "hand" &&
    game.players.player.hand[selection.index] !== undefined;
  const deployLegal =
    isPlayerRear &&
    selection?.kind === "hand" && handIsUnit
      ? canDeploy(game, "player", selection.index, sector, rules)
      : false;

  let zoneRing = "border-zinc-800";
  if (deployLegal) zoneRing = "border-emerald-600 border-dashed";

  return (
    <div
      className={`flex min-h-[96px] flex-1 flex-col rounded border ${zoneRing} bg-zinc-900/60 p-1`}
      onClick={deployLegal ? () => deployTo(sector) : undefined}
      title={deployLegal ? "Déployer ici" : undefined}
    >
      <div className="flex items-center justify-between text-[9px] uppercase tracking-wide text-zinc-500">
        <span>{POS_LABELS[position]}</span>
        <span>
          {units.length}/{cap}
        </span>
      </div>
      <div className="mt-1 flex flex-1 flex-row flex-wrap gap-1">
        {units.map((u) => (
          <UnitTile key={u.uid} unit={u} />
        ))}
      </div>
    </div>
  );
}

/**
 * Bandeau central : identité, propriétaire et capture de chaque secteur.
 */
function SectorHeader({ sector }: { sector: SectorIndex }) {
  const game = useGameStore((s) => s.game);
  const sec = game.sectors[sector];
  const env = ENVIRONMENTS.find((e) => e.id === sec.env);
  const ownerLabel =
    sec.owner === null
      ? "Neutre"
      : sec.owner === "player"
        ? "Vous"
        : "Ennemi";
  return (
    <div
      className={`rounded-lg border px-1.5 py-1 text-center ${
        sec.contested
          ? "border-amber-600 bg-amber-950/30"
          : sec.owner === "player"
            ? "border-emerald-700 bg-emerald-950/20"
            : sec.owner === "enemy"
              ? "border-red-800 bg-red-950/20"
              : "border-zinc-800 bg-zinc-900"
      }`}
    >
      <div className="text-[11px] font-bold text-zinc-200">
        Secteur {sec.index + 1} — {env?.name ?? sec.env}
      </div>
      <div className="text-[10px] text-zinc-400">
        {ownerLabel}
        {sec.contested && (
          <span className="ml-1 font-bold text-amber-400">CONTESTÉ</span>
        )}
      </div>
      <div className="flex justify-around text-[10px]">
        <span className="text-emerald-400">
          Capture vous : {sec.capture.player}/2
        </span>
        <span className="text-red-400">
          Capture enn. : {sec.capture.enemy}/2
        </span>
      </div>
      {sec.support && (
        <div className="text-[10px] text-sky-400">
          Soutien ({sec.support.side === "player" ? "vous" : "ennemi"})
        </div>
      )}
    </div>
  );
}

/**
 * Une rangée horizontale de zones couvrant les 5 secteurs.
 * `rows` : positions affichées, de haut en bas dans la colonne centrale.
 */
function ZoneRow({
  side,
  positions,
}: {
  side: Side;
  positions: Position[];
}) {
  const game = useGameStore((s) => s.game);
  return (
    <div className="grid flex-1 grid-cols-5 gap-2 px-2">
      {game.sectors.map((sec) => (
        <div key={sec.index} className="flex flex-col gap-1 min-h-0">
          {positions.map((pos) => (
            <Zone key={pos} side={side} sector={sec.index} position={pos} />
          ))}
        </div>
      ))}
    </div>
  );
}

/**
 * Table de duel : disposition symétrique.
 *
 *   ┌──────────────────────────────────────────────┐
 *   │  Arrière-garde ennemie                      │  ↑ on part de chez l'ennemi
 *   │  Front ennemi                                │
 *   │  Incursion ennemie                             │  ↓ progression vers le centre
 *   │  ── bandeau secteurs (propriétaire, capture) ──  │
 *   │  Incursion joueur      (miroir)             │  ↑ progression vers le centre
 *   │  Front joueur                                               │
 *   │  Arrière-garde joueur                       │  ↓ ici, chez vous
 *   └──────────────────────────────────────────────┘
 *
 * Les deux armées « avancent » l'une vers l'autre à travers le centre.
 */
export function Board() {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto py-1">
      {/* Camp adverse : arrière-garde en haut, incursion vers le centre. */}
      <ZoneRow side="enemy" positions={["rear", "front", "incursion"]} />
      {/* Bandeau central : état des 5 secteurs. */}
      <div className="grid grid-cols-5 gap-2 px-2">
        {Array.from({ length: 5 }, (_, i) => (
          <SectorHeader key={i} sector={i as 0 | 1 | 2 | 3 | 4} />
        ))}
      </div>
      {/* Camp joueur : miroir inversé (incursion vers le centre). */}
      <ZoneRow side="player" positions={["incursion", "front", "rear"]} />
    </div>
  );
}