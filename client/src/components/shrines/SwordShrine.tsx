import { useState } from "react";
import { Brain, Check, Sparkles, Swords, X } from "lucide-react";
import { pickRiddle, type SwordsmanRiddle } from "../../data/swordsmanRiddles.js";
import { InputGate, useInputLock } from "../game/InputLock";
import "./shrines.css";
export type ShrineResult = {
  success: boolean;
  closed?: boolean;
  corrupt?: boolean;
  damageMultiplier?: number;
  doubleChance?: number;
  message: string;
};
export type ShrineProps = {
  onComplete: (result: ShrineResult) => void;
  onDamage?: (amount: number) => void;
};
export default function SwordShrine({ onComplete }: ShrineProps) {
  const [phase, setPhase] = useState<"idle" | "playing" | "result">("idle");
  const [riddle, setRiddle] = useState<SwordsmanRiddle | null>(null);
  const [answer, setAnswer] = useState(0);
  const [picked, setPicked] = useState(0);
  const [success, setSuccess] = useState(false);
  const lock = useInputLock(phase);
  return (
    <section
      className="shrine-shell shrine-panel shrine-trial-card sword-trial"
      aria-label="劍士試煉：數學迷宮"
    >
      <InputGate lock={lock}>
      <div className="shrine-content">
        <div className="shrine-header-row">
          <div>
            <p className="shrine-eyebrow">SWORDSMAN TRIAL · 01</p>
            <h2 className="shrine-title">守衛的荒謬三選一</h2>
            <p className="shrine-subtitle">
              守衛說這是哲學題，骰神說這是三分之一。
            </p>
          </div>
          <Swords size={34} color="var(--shrine-gold)" />
        </div>
        {phase === "idle" && (
          <div className="shrine-start-card">
            <div>
              <div className="shrine-start-glyph">
                <Brain />
              </div>
              <p>
                回答守衛的荒謬問題。答對後，劍士技能池隨機一招永久傷害加倍；猜錯也能學技能，只是傷害打五折。先試煉，再擲骰結算。
              </p>
              <button
                className="shrine-button primary"
                onClick={() => {
                  if (lock.locked) return;
                  setRiddle(pickRiddle());
                  setAnswer(Math.floor(Math.random() * 3));
                  setPhase("playing");
                }}
              >
                <Sparkles size={16} />
                開始試煉
              </button>
            </div>
          </div>
        )}
        {phase === "playing" && riddle && (
          <div className="sword-maze">
            <div className="sword-signboard" role="heading" aria-level={3}>
              <span className="sword-sign-label">迷宮守衛的考題 · 三扇門選一扇</span>
              <p className="sword-question">「{riddle.question}」</p>
            </div>
            <div className="shrine-choice-grid sword-doors">
              {riddle.options.map((option, i) => (
                <button
                  className="shrine-choice"
                  key={option.text}
                  onClick={() => {
                    if (lock.locked) return;
                    setPicked(i);
                    setSuccess(i === answer);
                    setPhase("result");
                  }}
                >
                  <span className="choice-index">選項 0{i + 1}</span>
                  <span className="sword-door-answer">{option.text}</span>
                </button>
              ))}
            </div>
            <p className="sword-hint">只有一扇門是守衛心中的答案：猜中＝劍士技能永久傷害加倍，猜錯＝傷害減半。</p>
          </div>
        )}
        {phase === "result" && (
          <div className={`shrine-result ${success ? "success" : "failure"}`}>
            <h3>
              {success ? (
                <>
                  <Check size={18} />
                  機率認可了你的智慧
                </>
              ) : (
                <>
                  <X size={18} />
                  「沒文化，真可怕。」
                </>
              )}
            </h3>
            {riddle && (
              <div className="shrine-dialogue">
                <strong>你答「{riddle.options[picked].text}」：</strong>
                {riddle.options[picked].quip}
              </div>
            )}
            <p>
              {success
                ? "守衛沉默三秒：這題其實沒有標準答案，但你猜中了我的答案。劍士技能池將有一招永久傷害加倍！"
                : "守衛舉起「文化沙漠」旗子。你仍可選一招劍士技能，但傷害減半。"}
            </p>
            <div className="shrine-action-row">
              <button
                className="shrine-button primary"
                onClick={() =>
                  onComplete({
                    success,
                    damageMultiplier: success ? 1 : 0.5,
                    ...(success ? { doubleChance: 1 } : {}),
                    message: success
                      ? "答對了！劍士技能池中，一招帶有永久傷害加倍標記。先擲骰，再選技能。"
                      : "被守衛嘲笑沒文化。偷學的劍士技能傷害減半，但命運骰子的品質仍會生效。",
                  })
                }
              >
                進入祭壇擲骰
              </button>
            </div>
          </div>
        )}
      </div>
      </InputGate>
    </section>
  );
}
