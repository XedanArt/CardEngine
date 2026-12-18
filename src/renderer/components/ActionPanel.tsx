import {
  attackableTargets,
  canAttackBase,
  canPlayTactic,
  getCard,
  legalMoves,
} from "../../game";
import type { ReactNode } from "react";
import type { Position, SectorIndex, Stance } from "../../game";
import { useGameStore } from "../state/game.store";

const STANCE_LABELS: Record<Stance, string> = {
  offensive: "Offensive",
  defensive: "Défensive",
  mobility: "Mobilité",
  tactical: "Tactique",
};

const POS_LABELS: Record<Position, string> = {
  rear: "Arrière-garde",
  front: "Front",
  incursion: "Incursion",
};

/**
 * Panneau contextuel : expose les actions légales de la sélection
 * courante (carte en main ou unité alliée). Les boutons impossibles
 * sont désactivés avec une explication au survol.
 */
export function ActionPanel() {
  const game = useGameStore((s) => s.game);
  const rules = useGameStore((s) => s.rules);
  const selection = useGameStore((s) => s.selection);
  const deployStance = useGameStore((s) => s.deployStance);
  const setDeployStance = useGameStore((s) => s.setDeployStance);
  const attackSelected = useGameStore((s) => s.attackSelected);
  const moveSelected = useGameStore((s) => s.moveSelected);
  const changeStance = useGameStore((s) => s.changeStance);
  const playSelectedTactic = useGameStore((s) => s.playSelectedTactic);
  const playSelectedSupport = useGameStore((s) => s.playSelectedSupport);
  const clearSelection = useGameStore((s) => s.clearSelection);

  const btn =
    "rounded bg-zinc-700 px-2 py-1 text-xs text-zinc-100 hover:bg-zinc-600 disabled:opacity-40 disabled:cursor-not-allowed";

  let body: ReactNode = null;

  if (selection?.kind === "hand") {
    const def = getCard(game.players.player.hand[selection.index]);
    if (!def) return null;

    if (def.kind === "unit") {
      body = (
        <>
          <span className="text-xs text-zinc-400">
            Posture au déploiement :
          </span>
          <div className="flex gap-1">
            {(Object.keys(STANCE_LABELS) as Stance[]).map((s) => (
              <button
                key={s}
                onClick={() => setDeployStance(s)}
                className={btn + (s === deployStance ? " ring-2 ring-indigo-400" : "")}
              >
                {STANCE_LABELS[s]}
              </button>
            ))}
          </div>
          <span className="text-[11px] text-zinc-500">
            Cliquez sur une zone d'arrière-garde (bordure verte) pour déployer.
          </span>
        </>
      );
    } else if (def.kind === "tactic") {
      const legal = canPlayTactic(game, "player", selection.index, rules);
      body = (
        <>
          <button
            onClick={playSelectedTactic}
            disabled={!legal}
            title={legal ? "Jouer la tactique" : "Aucune cible légale / PC insuffisants"}
            className={btn}
          >
            Jouer « {def.name} » ({def.cost} PC)
          </button>
          <span className="text-[11px] text-zinc-500">{def.text}</span>
        </>
      );
    } else if (def.kind === "equipment") {
      body = (
        <span className="text-[11px] text-zinc-500">
          Cliquez sur une unité alliée pour attacher « {def.name} » ({def.cost} PC).
        </span>
      );
    } else {
      // soutien
      body = (
        <>
          <span className="text-xs text-zinc-400">
            Placer le soutien « {def.name} » ({def.cost} PC) sur :
          </span>
          <div className="flex gap-1">
            {([0, 1, 2, 3, 4] as SectorIndex[]).map((sec) => (
              <button key={sec} onClick={() => playSelectedSupport(sec)} className={btn}>
                Secteur {sec + 1}
              </button>
            ))}
          </div>
          <span className="text-[11px] text-zinc-500">{def.text}</span>
        </>
      );
    }
  } else if (selection?.kind === "unit") {
    const unit = game.units[selection.uid];
    if (!unit) return null;
    const def = getCard(unit.defId);
    const moves = legalMoves(game, unit, rules);
    const targets = attackableTargets(game, unit, rules);
    const baseAttack = canAttackBase(game, unit);
    const hasActions = moves.length > 0 || targets.length > 0;

    body = (
      <>
        <span className="text-xs font-bold text-zinc-200">
          {def.name} — {def.cost} PC
        </span>
        <div className="flex flex-wrap gap-1">
          {moves.map((p) => (
            <button key={p} onClick={() => moveSelected(p)} className={btn}>
              → {POS_LABELS[p]}
            </button>
          ))}
          {targets.map(({ targetUid }) =>
            targetUid === null ? (
              <button
                key="base"
                onClick={() => attackSelected(null)}
                disabled={!baseAttack}
                title={baseAttack ? "Attaquer la base adverse" : "Position non autorisée pour attaquer la base"}
                className={btn + " bg-red-900 hover:bg-red-800"}
              >
                ⚔ Base adverse
              </button>
            ) : (
              <button
                key={targetUid}
                onClick={() => attackSelected(targetUid)}
                className={btn + " bg-red-900 hover:bg-red-800"}
              >
                ⚔ {game.units[targetUid] ? getCard(game.units[targetUid].defId).name : "?"}
              </button>
            ),
          )}
          {(Object.keys(STANCE_LABELS) as Stance[]).map((s) => (
            <button
              key={s}
              onClick={() => changeStance(s)}
              disabled={unit.stance === s || unit.actedThisTurn}
              title={
                unit.actedThisTurn
                  ? "L'unité a déjà agi cette manche"
                  : "Changer de posture (1 PC, consomme l'action)"
              }
              className={btn + (s === unit.stance ? " ring-2 ring-amber-500" : "")}
            >
              {STANCE_LABELS[s]}
            </button>
          ))}
          {!hasActions && unit.actedThisTurn && (
            <span className="text-[11px] text-zinc-500">A déjà agi cette manche.</span>
          )}
        </div>
      </>
    );
  }

  if (!body) return null;

  return (
    <div className="flex shrink-0 flex-col gap-1 border-t border-zinc-800 bg-zinc-900 px-2 py-1.5">
      <div className="flex items-center gap-2">
        {body}
        <button onClick={clearSelection} className={btn + " ml-auto"}>
          ✕ Désélectionner
        </button>
      </div>
    </div>
  );
}