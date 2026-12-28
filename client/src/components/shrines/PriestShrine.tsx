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
import { playSfx } from "../../systems/soundEngine.js";
import { PRIEST_TRIAL_SECONDS } from "../../systems/shrineTargets.js";
import GoddessArt from "../game/GoddessArt";
import { InputGate, TRIAL_SETTLE_MS, useInputLock } from "../game/InputLock";
import { DARK_BONUS } from "../../data/balance.js";
import "./shrines.css";

export type ShrineResult = {
  success: boolean;
  closed?: boolean;
  corrupt?: boolean;
  /** 聖光路線: the priest kept the faith (no corruption). */
  holy?: boolean;
  damageMultiplier?: number;
  doubleChance?: number;
  message: string;
};

export type ShrineProps = {
  onComplete: (result: ShrineResult) => void;
  onDamage?: (amount: number) => void;
  /** A priest at their own lake chooses 聖光 or 暗影; other classes only fall. */
  faithChoice?: boolean;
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

/** 10-second trial. Re-exported so tests and copy share one number. */
export const PRIEST_TIME_LIMIT = PRIEST_TRIAL_SECONDS;
/** The smug lake goddess drags out her questions once time runs low. */
export const GODDESS_TAUNT = "哎呀～剩不到 6 秒囉，你確定掉的是這根骨頭嗎？嘻嘻～";
export const TAUNT_UNDER_SECONDS = 6;
/** 6～10 s left: the skeleton shivers and nags. */
export const SKELETON_NAG = "快點丟蛋啊！我的骨頭在湖底泡太久要長青苔了！";
/** Under 3 s: red edge alarm + ticking. */
export const ALARM_UNDER_SECONDS = 3;

export type Urgency = "nag" | "taunt" | "alarm" | "over";
/** Which hurry-up show plays for the time left. */
export function urgencyFor(seconds: number): Urgency {
  if (seconds <= 0) return "over";
  if (seconds < ALARM_UNDER_SECONDS) return "alarm";
  if (seconds < TAUNT_UNDER_SECONDS) return "taunt";
  return "nag";
}

/** "10.0s" → "0.0s", one decimal, never negative. */
export function timerLabel(seconds: number) {
  return `${Math.max(0, seconds).toFixed(1)}s`;
}

/** A random order of 0..n-1 (Fisher–Yates), for the goddess's options. */
export function shuffledOrder(n: number, rng: () => number = Math.random) {
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.min(0.999999, Math.max(0, rng())) * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

const DARK_RESULT: ShrineResult = {
  success: true,
  corrupt: true,
  message:
    "連續吐槽答對！骷髏取回骨頭，並把邪惡力量塞進你的祈禱書。牧師將轉為【牧師（邪惡）】。",
};
/** Non-priests: the lake teaches a priest skill; no corruption, no class change. */
const LEARN_RESULT: ShrineResult = {
  success: true,
  message:
    "骷髏把骨頭裝回去，感動得當場跳起勝利舞。湖中女神：「謝謝你，外行的冒險者。作為謝禮，挑一招牧師絕學帶走吧——放心，不會黑化。」",
};
const HOLY_RESULT: ShrineResult = {
  success: true,
  holy: true,
  message:
    "你把骷髏遞來的邪惡祈禱書退了回去。湖面亮起白光，女神親手淨化你的雙骰樣本空間：你成為【牧師（聖光）】，治療與護盾 +25%，擲出一般對子（最高 4+4）的機率提升，並獲得【神聖審判】。",
};

export default function PriestShrine({ onComplete, faithChoice = false }: ShrineProps) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [remaining, setRemaining] = useState<number>(PRIEST_TIME_LIMIT);
  // Options are reshuffled every time a question is asked.
  const [order, setOrder] = useState<number[]>([0, 1, 2]);
  const lastTickRef = useRef(0);
  const [message, setMessage] = useState("");
  const [pendingResult, setPendingResult] = useState<ShrineResult | null>(null);
  const [finalResult, setFinalResult] = useState<ShrineResult | null>(null);
  const deadlineRef = useRef(0);
  const finishedRef = useRef(false);
  // Questions swap under the pointer: a click spree must not answer the next one.
  const lock = useInputLock(phase, false, TRIAL_SETTLE_MS);
  /** The clock beats the pointer, even between two 100 ms ticks. */
  const timeIsUp = () => finishedRef.current || Date.now() >= deadlineRef.current;

  const startTrial = () => {
    if (lock.locked || phase !== "idle") return;
    deadlineRef.current = Date.now() + PRIEST_TIME_LIMIT * 1000;
    finishedRef.current = false;
    lastTickRef.current = 0;
    setRemaining(PRIEST_TIME_LIMIT);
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
    if (lock.locked || phase !== "lake" || timeIsUp()) return;
    setMessage("湖面浮出一張過分有禮貌的臉：『你掉的是金蛋還是銀蛋？』");
    setOrder(shuffledOrder(Q1.length));
    setPhase("question1");
  };

  const answer = (index: number, question: 1 | 2) => {
    if (lock.locked || phase !== `question${question}` || timeIsUp()) return;
    if (question === 1) {
      if (index !== 2) {
        failDialogue("女神把蛋放回湖裡：『答非所問，請帶著你的貪心離場。』");
        return;
      }
      setMessage(
        "女神眨眨眼，舉起一根白骨：『還是這根白色的骨頭？（舉起一模一樣的骨頭）』"
      );
      setOrder(shuffledOrder(Q2.length));
      setPhase("question2");
      return;
    }
    if (index !== 0) {
      failDialogue("女神和骷髏同時嘆氣：『你連骨頭都要挑貴的，這不叫虔誠。』");
      return;
    }
    if (finishedRef.current) return;
    finishedRef.current = true;
    setPendingResult(faithChoice ? DARK_RESULT : LEARN_RESULT);
    setMessage(
      faithChoice
        ? "骷髏遞來邪惡祈禱書，湖中女神同時舉起一盞聖光。你的信仰要往哪邊走？"
        : LEARN_RESULT.message
    );
    setPhase("reward");
  };

  useEffect(() => {
    if (!(phase === "lake" || phase === "question1" || phase === "question2"))
      return;
    const timer = window.setInterval(() => {
      const next = Math.max(0, deadlineRef.current - Date.now());
      setRemaining(next / 1000);
      // Last 3 s: one quick tick per second.
      const whole = Math.ceil(next / 1000);
      if (next > 0 && whole <= ALARM_UNDER_SECONDS && whole !== lastTickRef.current) {
        lastTickRef.current = whole;
        playSfx("tick");
      }
      if (next <= 0 && !finishedRef.current) {
        finishedRef.current = true;
        const result: ShrineResult = {
          success: false,
          closed: true,
          message:
            `${PRIEST_TIME_LIMIT} 秒到了。骷髏一腳把你踹出房門：『連蛋都還沒丟完，請回去重新做人。』祭壇已關閉。`,
        };
        setMessage(result.message);
        setFinalResult(result);
        setPhase("settled");
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [phase]);

  const timing = phase === "lake" || phase === "question1" || phase === "question2";
  const urgency = timing ? urgencyFor(remaining) : "over";
  const hurry =
    (phase === "question1" || phase === "question2") &&
    (urgency === "taunt" || urgency === "alarm");

  const confirmReward = (choice: ShrineResult | null = pendingResult) => {
    if (lock.locked || phase !== "reward" || !choice) return;
    setFinalResult(choice);
    setPhase("settled");
  };

  /** The bar is the clock: full at the start, empty at 0. */
  const timeLeft = Math.min(100, Math.max(0, (remaining / PRIEST_TIME_LIMIT) * 100));

  return (
    <section
      className={`shrine-shell shrine-panel shrine-trial-card priest-trial urgency-${urgency}`}
      data-urgency={urgency}
      aria-label="牧師試煉：湖中女神與社恐骷髏"
    >
      <InputGate lock={lock}>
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
                {PRIEST_TIME_LIMIT} 秒內點蛋，把它丟進湖裡，然後連續選中兩個正確吐槽。成功會獲得腐化標記；超時則祭壇關閉。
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
                <strong
                  className={`shrine-time ${urgency === "taunt" || urgency === "alarm" ? "is-hurry" : ""}`}
                  data-testid="priest-timer"
                >
                  {timerLabel(remaining)}
                </strong>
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
            <div
              className="shrine-progress-track"
              role="progressbar"
              aria-label="牧師試煉剩餘時間"
              aria-valuemin={0}
              aria-valuemax={PRIEST_TIME_LIMIT}
              aria-valuenow={Math.ceil(remaining)}
            >
              <div
                className={`shrine-progress-fill is-clock ${urgency === "alarm" ? "is-danger" : ""}`}
                data-testid="priest-time-bar"
                style={{ width: `${timeLeft}%` }}
              />
            </div>
            <div className="shrine-priest-arena">
              <div className="shrine-moon" aria-hidden="true" />
              <div
                className={`shrine-skeleton ${urgency === "nag" ? "is-shaking" : ""}`}
                aria-label="少了一根骨頭的骷髏"
              >
                <Skull size={62} />
                {urgency === "nag" && <em className="skeleton-nag">{SKELETON_NAG}</em>}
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
                  {order.map((index, slot) => (
                    <button
                      key={Q1[index]}
                      className="shrine-choice"
                      type="button"
                      onClick={() => answer(index, 1)}
                    >
                      <span className="choice-index">
                        湖之選擇 0{slot + 1}
                      </span>
                      {Q1[index]}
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
                  {order.map((index, slot) => (
                    <button
                      key={Q2[index]}
                      className="shrine-choice"
                      type="button"
                      onClick={() => answer(index, 2)}
                    >
                      <span className="choice-index">
                        骨頭之選擇 0{slot + 1}
                      </span>
                      {Q2[index]}
                    </button>
                  ))}
                </div>
              </>
            )}
          </>
        )}

        {phase === "reward" && pendingResult && faithChoice && (
          <div className="shrine-inline-result">
            <div className="shrine-result success faith-fork">
              <h3>
                <Sparkles size={18} /> 信仰抉擇：光明，還是黑暗？
              </h3>
              <p>{message}</p>
              <div className="faith-choice-grid" role="group" aria-label="選擇牧師的信仰路線">
                <button
                  className="faith-choice is-holy"
                  type="button"
                  onClick={() => confirmReward(HOLY_RESULT)}
                >
                  <img src={ASSETS.priest} alt="" />
                  <strong>【堅守聖光・大聖女覺醒】</strong>
                  <span>不黑化・保留神聖技能｜治療與護盾 +25%｜一般對子機率提升｜獲得【神聖審判】→ 牧師（聖光）</span>
                </button>
                <button
                  className="faith-choice is-dark"
                  type="button"
                  onClick={() => confirmReward(DARK_RESULT)}
                >
                  <img src={ASSETS.priestevil} alt="" />
                  <strong>【擁抱暗影・腹黑墮落】</strong>
                  <span>神聖技能鎖定｜獲得【暗影鞭笞】【靈魂虹吸】｜攻擊 +{Math.round(DARK_BONUS * 100)}%｜不限職業黑化贈禮 → 牧師（邪惡）</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {phase === "reward" && pendingResult && !faithChoice && (
          <div className="shrine-inline-result">
            <div className="shrine-result success">
              <h3>
                <Sparkles size={18} /> 白骨頭物歸原主
              </h3>
              <p>{message}</p>
              <div className="shrine-dialogue">
                <strong>骷髏：</strong>
                「黑化？那是牧師同行才有的福利啦。你就安心偷學一招吧！」
              </div>
              <div className="shrine-action-row">
                <button
                  className="shrine-button primary"
                  type="button"
                  onClick={() => confirmReward()}
                >
                  收下謝禮，偷學牧師絕學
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
                  finalResult.holy
                    ? "牧師試煉完成：大聖女覺醒"
                    : finalResult.corrupt
                      ? "牧師試煉完成：邪惡誕生"
                      : "牧師試煉完成：偷學成功"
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
      </InputGate>
    </section>
  );
}
