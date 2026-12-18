import { effectiveStats, getCard, unitKeywords } from "../../game";
import type { Keyword, Stance, UnitInstance } from "../../game";
import { useGameStore } from "../state/game.store";

const STANCE_LABELS: Record<Stance, string> = {
  offensive: "Off.",
  defensive: "Déf.",
  mobility: "Mob.",
  tactical: "Taq.",
};

const KEYWORD_LABELS: Record<Keyword["k"], string> = {
  percee: "Percée",
  predation: "Prédation",
  meute: "Meute",
  territorialite: "Territorialité",
  instinct: "Instinct",
  adaptation: "Adaptation",
  synchro: "Synchro",
  marquage: "Marquage",
  reconnaissance: "Recon.",
  couverture: "Couverture",
  contre: "Contre",
  esquive: "Esquive",
};

export function UnitTile({ unit }: { unit: UnitInstance }) {
  const game = useGameStore((s) => s.game);
  const rules = useGameStore((s) => s.rules);
  const selection = useGameStore((s) => s.selection);
  const clickEnemyUnit = useGameStore((s) => s.clickEnemyUnit);
  const clickOwnUnit = useGameStore((s) => s.clickOwnUnit);

  const def = getCard(unit.defId);
  const eff = effectiveStats(game, unit, rules);
  const kws = unitKeywords(game, unit);
  const isSelected = selection?.kind === "unit" && selection.uid === unit.uid;
  const isEnemy = unit.side === "enemy";
  const hpPct = Math.max(0, Math.round((unit.hp / unit.maxHp) * 100));

  let ring = "border-zinc-700";
  if (isSelected) ring = "border-indigo-400 ring-1 ring-indigo-400";
  else if (isEnemy) ring = "border-red-900";
  const dim = unit.actedThisTurn ? "opacity-60" : "";

  const title = [
    `${def.name}`,
    `O ${eff.off} / D ${eff.def} / M ${eff.mob} / T ${eff.tac}`,
    `PV ${unit.hp}/${unit.maxHp}`,
    `Posture ${STANCE_LABELS[unit.stance]}`,
    kws.map((k) => KEYWORD_LABELS[k.k]).join(", "),
    unit.marked ? "Marqué (+1 dégât subis)" : "",
    unit.equipment ? `Équipé : ${getCard(unit.equipment).name}` : "",
    def.text,
  ]
    .filter(Boolean)
    .join("\n");

  return (
    <button
      title={title}
      onClick={() => (isEnemy ? clickEnemyUnit(unit.uid) : clickOwnUnit(unit.uid))}
      className={`min-w-0 flex-1 rounded border ${ring} ${dim} bg-zinc-800 px-1.5 py-1 text-left hover:border-zinc-500`}
    >
      <div className="truncate text-[11px] font-bold text-zinc-100">{def.name}</div>
      <div className="flex justify-between text-[10px] text-zinc-400">
        <span>
          O{eff.off} D{eff.def} M{eff.mob} T{eff.tac}
        </span>
        <span className="text-amber-400">{STANCE_LABELS[unit.stance]}</span>
      </div>
      <div className="mt-0.5 h-1 w-full rounded bg-zinc-700">
        <div
          className={`h-1 rounded ${hpPct > 50 ? "bg-emerald-500" : hpPct > 25 ? "bg-amber-500" : "bg-red-500"}`}
          style={{ width: `${hpPct}%` }}
        />
      </div>
      <div className="text-[10px] text-zinc-500">
        PV {unit.hp}/{unit.maxHp}
      </div>
    </button>
  );
}