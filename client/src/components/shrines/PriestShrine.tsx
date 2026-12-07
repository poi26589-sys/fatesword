import { useEffect, useRef, useState } from "react";
import {
  Clock3,
  Egg,
  HeartHandshake,
  Skull,
  Sparkles,
  Waves,
  X,
} from "lucide-react";
import { ASSETS } from "../game/assets";
import GoddessArt from "../game/GoddessArt";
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

type Phase = "idle" | "lake" | "question1" | "question2" | "reward" | "settled";

const Q1 = [
  "金蛋。女神，請把它交出來。",
  "銀蛋。反正銀色很有儀式感。",
  "都不是，是白色的骨頭！",
];
const Q2 = [
  "對，就是你手上那根一模一樣的白色骨頭。",
  "不，我要湖底那根看起來比較貴的。",
  "兩根都要，這叫神聖的批發。",
];

/** The smug lake goddess drags out her questions once time runs low. */
export const GODDESS_TAUNT = "哎呀～剩不到 10 秒囉，你確定掉的是這根骨頭嗎？嘻嘻～";
export const TAUNT_UNDER_SECONDS = 10;

function timerLabel(seconds: number) {
  return `${Math.max(0, Math.ceil(seconds)).toString().padStart(2, "0")}s`;
}

export default function PriestShrine({ onComplete }: ShrineProps) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [remaining, setRemaining] = useState(60);
  const [message, setMessage] = useState("");
  const [pendingResult, setPendingResult] = useState<ShrineResult | null>(null);
  const [finalResult, setFinalResult] = useState<ShrineResult | null>(null);
  const deadlineRef = useRef(0);
  const finishedRef = useRef(false);

  const startTrial = () => {
    deadlineRef.current = Date.now() + 60_000;
    finishedRef.current = false;
    setRemaining(60);
    setMessage("");
    setPendingResult(null);
    setFinalResult(null);
    setPhase("lake");
  };

  const failDialogue = (why: string) => {
    if (finishedRef.current) return;
    setMessage(why);
    setPhase("lake");
  };

  const clickEgg = () => {
    if (phase !== "lake") return;
    setMessage("湖面浮出一張過分有禮貌的臉：『你掉的是金蛋還是銀蛋？』");
    setPhase("question1");
  };

  const answer = (index: number, question: 1 | 2) => {
    if (question === 1) {
      if (index !== 2) {
        failDialogue("女神把蛋放回湖裡：『答非所問，請帶著你的貪心離場。』");
        return;
      }
      setMessage(
        "女神眨眨眼，舉起一根白骨：『還是這根白色的骨頭？（舉起一模一樣的骨頭）』"
      );
      setPhase("question2");
      return;
    }
    if (index !== 0) {
      failDialogue("女神和骷髏同時嘆氣：『你連骨頭都要挑貴的，這不叫虔誠。』");
      return;
    }
    if (finishedRef.current) return;
    finishedRef.current = true;
    const result: ShrineResult = {
      success: true,
      corrupt: true,
      message:
        "連續吐槽答對！骷髏取回骨頭，並把邪惡力量塞進你的祈禱書。牧師將轉為【牧師（邪惡）】。",
    };
    setPendingResult(result);
    setMessage(
      "骷髏把骨頭裝回去，立刻開始跳一支不太神聖的勝利舞。接受邪惡力量嗎？"
    );
    setPhase("reward");
  };

  useEffect(() => {
    if (!(phase === "lake" || phase === "question1" || phase === "question2"))
      return;
    const timer = window.setInterval(() => {
      const next = Math.max(0, deadlineRef.current - Date.now());
      setRemaining(next / 1000);
      if (next <= 0 && !finishedRef.current) {
        finishedRef.current = true;
        const result: ShrineResult = {
          success: false,
          closed: true,
          message:
            "60 秒到了。骷髏把湖邊的門關上：『連蛋都還沒丟完，請回去重新做人。』祭壇已關閉。",
        };
        setMessage(result.message);
        setFinalResult(result);
        setPhase("settled");
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [phase]);

  const hurry =
    (phase === "question1" || phase === "question2") &&
    remaining > 0 &&
    remaining < TAUNT_UNDER_SECONDS;

  const confirmReward = () => {
    if (!pendingResult) return;
    setFinalResult(pendingResult);
    setPhase("settled");
  };

  const progress =
    phase === "lake"
      ? 18
      : phase === "question1"
        ? 48
        : phase === "question2"
          ? 76
          : phase === "reward" || phase === "settled"
            ? 100
            : 0;

  return (
    <section
      className="shrine-shell shrine-panel shrine-trial-card"
      aria-label="牧師試煉：湖中女神與社恐骷髏"
    >
      <div className="shrine-content">
        <div className="shrine-header-row">
          <div>
            <p className="shrine-eyebrow">PRIEST TRIAL · 03</p>
            <h2 className="shrine-title">湖中女神與社恐骷髏</h2>
            <p className="shrine-subtitle">
              一顆蛋、一個湖、一具缺骨頭的骷髏。真正的虔誠，是在女神面前拒絕拿金蛋。
            </p>
          </div>
          <Waves aria-hidden="true" size={34} color="var(--shrine-gold)" />
        </div>

        {phase === "idle" && (
          <div className="shrine-start-card">
            <div>
              <div className="shrine-start-glyph">
                <HeartHandshake aria-hidden="true" />
              </div>
              <p>
                60
                秒內點蛋，把它丟進湖裡，然後連續選中兩個正確吐槽。成功會獲得腐化標記；超時則祭壇關閉。
              </p>
              <button
                className="shrine-button primary"
                type="button"
                onClick={startTrial}
              >
                <Sparkles size={16} aria-hidden="true" />
                開始試煉
              </button>
            </div>
          </div>
        )}

        {(phase === "lake" ||
          phase === "question1" ||
          phase === "question2") && (
          <>
            <div className="shrine-meta-row">
              <span className="shrine-meta-item">
                <Clock3 size={15} /> 限時{" "}
                <strong className="shrine-time">{timerLabel(remaining)}</strong>
              </span>
              <span className="shrine-meta-item">
                <Skull size={15} /> 骨頭取回進度{" "}
                <strong>
                  {phase === "lake"
                    ? "0 / 2"
                    : phase === "question1"
                      ? "1 / 2"
                      : "2 / 2"}
                </strong>
              </span>
            </div>
            <div className="shrine-progress-track" aria-label="牧師試煉進度">
              <div
                className="shrine-progress-fill"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="shrine-priest-arena">
              <div className="shrine-moon" aria-hidden="true" />
              <div className="shrine-skeleton" aria-label="少了一根骨頭的骷髏">
                <Skull size={62} />
              </div>
              {phase !== "lake" && (
                <div className="shrine-goddess" aria-label="湖中女神托腮看戲，舉起一根普通白色骨頭">
                  <GoddessArt prop="bone" className="lake-goddess-art" />
                  <span>湖中女神</span>
                  {hurry && <em className="goddess-taunt">{GODDESS_TAUNT}</em>}
                </div>
              )}
              {phase === "lake" && (
                <button
                  className="shrine-egg"
                  type="button"
                  aria-label="把蛋丟進發光的湖"
                  onClick={clickEgg}
                >
                  <Egg aria-hidden="true" />
                  <small>點我丟湖</small>
                </button>
              )}
            </div>
            {phase === "lake" && (
              <div className="shrine-dialogue shrine-priest-dialogue">
                <strong>骷髏：</strong>
                {message
                  ? `${message} 再丟一次蛋，重新連續回答兩題！`
                  : "「那顆蛋看起來很適合拿來修補我的自尊……快點，別讓湖先睡著。」"}
              </div>
            )}
            {phase === "question1" && (
              <>
                <div className="shrine-dialogue shrine-priest-dialogue">
                  <strong>湖中女神：</strong>「你掉的是金蛋還是銀蛋？」
                </div>
                <div
                  className="shrine-choice-grid priest-choices"
                  role="group"
                  aria-label="回答湖中女神第一問"
                >
                  {Q1.map((choice, index) => (
                    <button
                      key={choice}
                      className="shrine-choice"
                      type="button"
                      onClick={() => answer(index, 1)}
                    >
                      <span className="choice-index">
                        湖之選擇 0{index + 1}
                      </span>
                      {choice}
                    </button>
                  ))}
                </div>
              </>
            )}
            {phase === "question2" && (
              <>
                <div className="shrine-dialogue shrine-priest-dialogue">
                  <strong>湖中女神：</strong>
                  「還是這根白色的骨頭？（舉起一模一樣的骨頭）」
                </div>
                <div
                  className="shrine-choice-grid priest-choices"
                  role="group"
                  aria-label="回答湖中女神第二問"
                >
                  {Q2.map((choice, index) => (
                    <button
                      key={choice}
                      className="shrine-choice"
                      type="button"
                      onClick={() => answer(index, 2)}
                    >
                      <span className="choice-index">
                        骨頭之選擇 0{index + 1}
                      </span>
                      {choice}
                    </button>
                  ))}
                </div>
              </>
            )}
          </>
        )}

        {phase === "reward" && pendingResult && (
          <div className="shrine-inline-result">
            <div className="shrine-result success">
              <img
                className="shrine-npc-preview evil-preview"
                src={ASSETS.priestevil}
                alt="光環裂成惡魔角、計畫通狂笑的邪惡牧師"
              />
              <h3>
                <Sparkles size={18} /> 邪惡力量已在湖面簽收
              </h3>
              <p>{message}</p>
              <div className="shrine-dialogue">
                <strong>骷髏：</strong>
                「神聖技能會鎖死，但我免費送你兩招暗黑攻擊技，這很划算吧？」
              </div>
              <div className="shrine-action-row">
                <button
                  className="shrine-button primary"
                  type="button"
                  onClick={confirmReward}
                >
                  接受腐化並結算
                </button>
              </div>
            </div>
          </div>
        )}

        {phase === "settled" && finalResult && (
          <div className="shrine-inline-result">
            <div
              className={`shrine-result ${finalResult.success ? "success" : "failure"}`}
            >
              <h3>
                {finalResult.success ? (
                  "牧師試煉完成：邪惡誕生"
                ) : finalResult.closed ? (
                  "祭壇關閉"
                ) : (
                  <>
                    <X size={18} /> 女神拒絕你的答案
                  </>
                )}
              </h3>
              <p>{finalResult.message}</p>
              <div className="shrine-action-row">
                <button
                  className="shrine-button primary"
                  type="button"
                  onClick={() => onComplete(finalResult)}
                >
                  返回祭壇
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
