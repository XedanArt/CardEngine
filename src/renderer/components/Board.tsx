import { ENVIRONMENTS, allUnitsOfSide, canDeploy, capacityFor } from "../../game";
import type { Position, SectorIndex, Side } from "../../game";
import { useGameStore } from "../state/game.store";
import { UnitTile } from "./UnitTile";

const POS_LABELS: Record<Position, string> = {
  rear: "Arrière-garde",
  front: "Front",
  incursion: "Incursion",
};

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

  // La zone arrière du joueur est cliquable :
  //  - carte unité en main sélectionnée → déploiement
  //  - unité alliée sélectionnée → rien ici (déplacement via ActionPanel)
  const isPlayerRear = side === "player" && position === "rear";
  const handIsUnit =
    selection?.kind === "hand" &&
    game.players.player.hand[selection.index] !== undefined;
  const deployLegal =
    isPlayerRear &&
    handIsUnit &&
    selection?.kind === "hand"
      ? canDeploy(game, "player", selection.index, sector, rules)
      : false;

  let zoneRing = "border-zinc-800";
  if (deployLegal) zoneRing = "border-emerald-600 border-dashed";

  return (
    <div
      className={`min-h-[52px] rounded border ${zoneRing} bg-zinc-900/60 p-1`}
      onClick={deployLegal ? () => deployTo(sector) : undefined}
      title={deployLegal ? "Déployer ici" : undefined}
    >
      <div className="flex items-center justify-between text-[9px] uppercase tracking-wide text-zinc-500">
        <span>
          {side === "player" ? "▼ Vous" : "▲ Ennemi"} — {POS_LABELS[position]}
        </span>
        <span>
          {units.length}/{cap}
        </span>
      </div>
      <div className="mt-1 space-y-1">
        {units.map((u) => (
          <UnitTile key={u.uid} unit={u} />
        ))}
      </div>
    </div>
  );
}

export function Board() {
  const game = useGameStore((s) => s.game);
  return (
    <div className="grid flex-1 grid-cols-5 gap-2 p-2">
      {game.sectors.map((sec) => {
        const env = ENVIRONMENTS.find((e) => e.id === sec.env);
        const ownerLabel =
          sec.owner === null
            ? "Neutre"
            : sec.owner === "player"
              ? "Vous"
              : "Ennemi";
        return (
          <div
            key={sec.index}
            className={`flex flex-col gap-1 rounded-lg border p-1.5 ${
              sec.contested
                ? "border-amber-600"
                : sec.owner === "player"
                  ? "border-emerald-700"
                  : sec.owner === "enemy"
                    ? "border-red-800"
                    : "border-zinc-800"
            }`}
          >
            <div className="rounded bg-zinc-800 px-1.5 py-1 text-center">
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
            <Zone side="enemy" sector={sec.index} position="rear" />
            <Zone side="player" sector={sec.index} position="rear" />
            <Zone side="enemy" sector={sec.index} position="front" />
            <Zone side="player" sector={sec.index} position="front" />
            <Zone side="enemy" sector={sec.index} position="incursion" />
            <Zone side="player" sector={sec.index} position="incursion" />
          </div>
        );
      })}
    </div>
  );
}