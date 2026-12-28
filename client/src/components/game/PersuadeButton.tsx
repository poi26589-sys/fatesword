import { PERSUADE_AFFINITY } from "../../systems/combatEngine.js";
import "./persuadeScene.css";

/** 「💬 嘴遁 ≥ 8 (31%)」; when 魔物好感 changed the target, a small tag shows the old one. */
export default function PersuadeButton({ goal, chance, note, disabled, onClick }: {
  goal: { base: number; target: number };
  /** Real chance of the next roll, 0..1 (systems/persuadeOdds.js). */
  chance: number;
  note: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      className="secondary-button compact persuade-button"
      onClick={onClick}
      disabled={disabled}
      title={`每場 1 次：雙骰 ≥ ${goal.target} 直接說服對手，魔物好感度 +${PERSUADE_AFFINITY.success}（雙六 +${PERSUADE_AFFINITY.doubleSix}），失敗浪費這回合${note ? `\n${note}` : ""}`}
      data-testid="persuade"
    >
      💬 嘴遁 ≥ {goal.target} ({Math.round(chance * 100)}%)
      {note && (
        <small className={goal.target < goal.base ? "is-easier" : "is-harder"}>
          <span>{goal.target < goal.base ? "👾好感 " : "👾討厭 "}</span>原 ≥ {goal.base}
        </small>
      )}
    </button>
  );
}
