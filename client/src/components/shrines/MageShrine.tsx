import { useEffect, useRef, useState } from "react";
import { Crosshair, Moon, Sparkles, Timer, Zap } from "lucide-react";
import { ASSETS } from "../game/assets";
import {
  MAGE_PITY,
  mageTrialSettings,
  pityLayers,
  recordTrialOutcome,
} from "../../systems/shrinePity.js";
import { emitComicImpact } from "../game/ComicImpact";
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
  onComplete: (r: ShrineResult) => void;
  onDamage?: (n: number) => void;
  /** Black-market perks carried into this trial (merchantItems.js). */
  perks?: { flyerBonus?: number; bananaPeel?: number };
  onUseItem?: (key: string) => void;
};

/** 【空手道雞專用香蕉皮】: the chicken slips once (20% slower, +4 s). */
export const BANANA = { slow: 0.8, seconds: 4 } as const;
export const BANANA_LINE = "🍌 咕?! 雞踩到香蕉皮滑倒了!!";
export function withBanana<T extends { seconds: number; speedMultiplier: number }>(
  settings: T,
  peel: boolean
) {
  return peel
    ? {
        ...settings,
        seconds: settings.seconds + BANANA.seconds,
        speedMultiplier: settings.speedMultiplier * BANANA.slow,
        banana: true,
      }
    : settings;
}
type Point = { x: number; y: number };
type Ghost = Point & { id: number };
type Feather = Point & { id: number; angle: number; distance: number };

/** Flashlight radius: the original 95px × 1.25. */
export const LIGHT_RADIUS = 95 * 1.25;
/** Base time between teleports; pity slows the chicken by stretching it. */
export const BASE_MOVE_MS = 380;
/** Afterimage left at the chicken's previous spot after each teleport. */
export const GHOST_MS = 300;
/** Hit-stop: the chicken freezes and the arena jolts briefly on a punch. */
export const HIT_STOP_MS = 140;
const FEATHER_MS = 650;
const HITS_NEEDED = 5;
/** The chicken moves 45% slower than the original tuning. */
export const CHICKEN_SPEED = 0.55;
/** Rhythm: 1.2 s of teleporting, then a 0.8 s karate pose (the opening). */
export const MOVE_PHASE_MS = 1200;
export const POSE_MS = 800;
const BUBBLE_MS = 950;
export const TAUNTS = [
  "太慢了弱雞!!",
  "就這？平時沒在運動？",
  "咕咕咕（看不起的眼神）",
  "打不到～略略略😜",
];
export const HIT_LINE = "咕哇!! 居然打中了?!";
type Bubble = Point & { id: number; text: string; kind: "miss" | "hit" };

/** Pose or move at `elapsed` ms into the round (pure, for tests). */
export function chickenPhase(elapsed: number) {
  return elapsed % (MOVE_PHASE_MS + POSE_MS) >= MOVE_PHASE_MS ? "pose" : "move";
}

export default function MageShrine({ onComplete, onDamage, perks, onUseItem }: ShrineProps) {
  const peel = (Number(perks?.bananaPeel) || 0) > 0;
  const [phase, setPhase] = useState<"idle" | "playing" | "result">("idle");
  const [settings, setSettings] = useState<
    ReturnType<typeof mageTrialSettings> & { banana?: boolean }
  >(() => withBanana(mageTrialSettings(pityLayers("mage")), peel));
  const [remaining, setRemaining] = useState(settings.seconds);
  const [hits, setHits] = useState(0);
  const hitsRef = useRef(0);
  const [chicken, setChicken] = useState<Point>({ x: 50, y: 50 });
  const chickenRef = useRef<Point>({ x: 50, y: 50 });
  const [ghosts, setGhosts] = useState<Ghost[]>([]);
  const [feathers, setFeathers] = useState<Feather[]>([]);
  const [hitStop, setHitStop] = useState(false);
  const hitStopUntil = useRef(0);
  const effectId = useRef(0);
  const [light, setLight] = useState<Point>({ x: 280, y: 175 });
  const [success, setSuccess] = useState(false);
  const [punch, setPunch] = useState<Point | null>(null);
  const [posing, setPosing] = useState(false);
  const [taunting, setTaunting] = useState(false);
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const lock = useInputLock(phase);
  const roundStart = useRef(0);
  const nextMoveAt = useRef(0);
  const deadline = useRef(0);
  const finished = useRef(false);
  const arena = useRef<HTMLDivElement>(null);
  const audio = useRef<AudioContext | null>(null);
  function cluck() {
    try {
      const ac = audio.current || (audio.current = new AudioContext());
      void ac.resume();
      [460, 760].forEach((freq, i) => {
        const t = ac.currentTime + i * 0.11;
        const osc = ac.createOscillator(),
          g = ac.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.48, t + 0.13);
        g.gain.setValueAtTime(0.08, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        osc.connect(g);
        g.connect(ac.destination);
        osc.start(t);
        osc.stop(t + 0.18);
      });
    } catch {}
  }
  /** Silly slide-whistle "bawk-bawk" for taunts; a falling squawk on hits. */
  function chirp(kind: "taunt" | "scream") {
    try {
      const ac = audio.current || (audio.current = new AudioContext());
      void ac.resume();
      const notes =
        kind === "taunt"
          ? [
              [520, 900],
              [900, 420],
              [600, 1000],
            ]
          : [[1300, 380]];
      notes.forEach(([from, to], i) => {
        const t = ac.currentTime + i * 0.12;
        const osc = ac.createOscillator(),
          g = ac.createGain();
        osc.type = kind === "taunt" ? "square" : "sawtooth";
        osc.frequency.setValueAtTime(from, t);
        osc.frequency.exponentialRampToValueAtTime(to, t + (kind === "taunt" ? 0.11 : 0.32));
        g.gain.setValueAtTime(0.05, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + (kind === "taunt" ? 0.12 : 0.36));
        osc.connect(g);
        g.connect(ac.destination);
        osc.start(t);
        osc.stop(t + 0.4);
      });
    } catch {}
  }
  function say(at: Point, text: string, kind: Bubble["kind"]) {
    const id = ++effectId.current;
    // Keep the bubble inside the arena (it is centred on x and sits above y).
    const x = Math.min(80, Math.max(20, at.x));
    const y = Math.max(22, at.y);
    setBubbles(list => [...list.slice(-2), { x, y, id, text, kind }]);
    setTimeout(() => setBubbles(list => list.filter(b => b.id !== id)), BUBBLE_MS);
  }
  function finish(won: boolean) {
    if (finished.current) return;
    finished.current = true;
    recordTrialOutcome("mage", won);
    setSuccess(won);
    setPhase("result");
  }
  function start() {
    if (lock.locked || phase !== "idle") return;
    // Re-read so a failure recorded from the developer panel applies now.
    const next = withBanana(mageTrialSettings(pityLayers("mage")), peel);
    if (peel) {
      onUseItem?.("bananaPeel");
      emitComicImpact(BANANA_LINE);
    }
    setSettings(next);
    deadline.current = Date.now() + next.seconds * 1000;
    finished.current = false;
    hitsRef.current = 0;
    hitStopUntil.current = 0;
    chickenRef.current = { x: 50, y: 50 };
    setHits(0);
    setRemaining(next.seconds);
    setChicken({ x: 50, y: 50 });
    setGhosts([]);
    setFeathers([]);
    setLight({ x: 280, y: 175 });
    setBubbles([]);
    setPosing(false);
    roundStart.current = Date.now();
    nextMoveAt.current = 0;
    setPhase("playing");
    cluck();
  }
  useEffect(() => {
    if (phase !== "playing") return;
    const timer = setInterval(() => {
      const r = Math.max(0, deadline.current - Date.now());
      setRemaining(r / 1000);
      if (!r) finish(false);
    }, 70);
    const moveMs = Math.round(
      BASE_MOVE_MS / settings.speedMultiplier / CHICKEN_SPEED
    );
    const movement = setInterval(
      () => {
        const now = Date.now();
        if (finished.current || now < hitStopUntil.current) return;
        const pose = chickenPhase(now - roundStart.current) === "pose";
        setPosing(pose);
        if (pose || now < nextMoveAt.current) return;
        nextMoveAt.current = now + moveMs;
        const from = chickenRef.current;
        const to = { x: 10 + Math.random() * 80, y: 20 + Math.random() * 60 };
        const id = ++effectId.current;
        setGhosts(list => [...list, { ...from, id }]);
        setTimeout(
          () => setGhosts(list => list.filter(g => g.id !== id)),
          GHOST_MS
        );
        chickenRef.current = to;
        setChicken(to);
      },
      50
    );
    return () => {
      clearInterval(timer);
      clearInterval(movement);
    };
  }, [phase, settings.speedMultiplier]);
  useEffect(
    () => () => {
      void audio.current?.close();
    },
    []
  );
  function hit() {
    if (lock.locked || phase !== "playing" || finished.current) return;
    hitsRef.current++;
    setHits(hitsRef.current);
    onDamage?.(1);
    cluck();
    const at = chickenRef.current;
    setPunch(at);
    setTimeout(() => setPunch(null), 200);
    hitStopUntil.current = Date.now() + HIT_STOP_MS;
    chirp("scream");
    say({ x: at.x, y: Math.max(8, at.y - 14) }, HIT_LINE, "hit");
    setHitStop(true);
    setTimeout(() => setHitStop(false), HIT_STOP_MS);
    const burst = Array.from({ length: 7 }, (_, i) => ({
      ...at,
      id: ++effectId.current,
      angle: (360 / 7) * i + Math.random() * 30,
      distance: 26 + Math.random() * 22,
    }));
    setFeathers(list => [...list, ...burst]);
    setTimeout(
      () =>
        setFeathers(list =>
          list.filter(f => !burst.some(b => b.id === f.id))
        ),
      FEATHER_MS
    );
    if (hitsRef.current >= HITS_NEEDED) finish(true);
  }
  /** A swing that misses the chicken: it taunts you at the click spot. */
  function miss(e: React.MouseEvent<HTMLDivElement>) {
    if (lock.locked || phase !== "playing" || finished.current) return;
    if ((e.target as Element).closest(".karate-chicken")) return;
    const r = arena.current?.getBoundingClientRect();
    if (!r) return;
    const at = {
      x: ((e.clientX - r.left) / r.width) * 100,
      y: ((e.clientY - r.top) / r.height) * 100,
    };
    say(at, TAUNTS[Math.floor(Math.random() * TAUNTS.length)], "miss");
    chirp("taunt");
    setTaunting(true);
    setTimeout(() => setTaunting(false), 700);
  }
  function move(e: React.PointerEvent<HTMLDivElement>) {
    if (phase !== "playing" || finished.current) return;
    const r = arena.current?.getBoundingClientRect();
    if (r) setLight({ x: e.clientX - r.left, y: e.clientY - r.top });
  }
  const pityHint = (
    <>
      {settings.layers > 0 && (
        <p className="shrine-pity-hint" role="status">
          🦵 {MAGE_PITY.hint}（保底 {settings.layers} 層：限時 {settings.seconds}{" "}
          秒、雞速 −{Math.round((1 - settings.speedMultiplier) * 100)}%）
        </p>
      )}
      {(peel || settings.banana) && phase !== "result" && (
        <p className="shrine-pity-hint perk-hint" role="status">
          🍌 黑市香蕉皮{phase === "idle" ? "已就位" : "生效中"}：雞會滑倒一次（雞速 −20%、限時 +4 秒）
        </p>
      )}
    </>
  );
  return (
    <section
      className="shrine-shell shrine-panel shrine-trial-card"
      aria-label="法師試煉：摸黑打空手道雞"
    >
      <InputGate lock={lock}>
      <div className="shrine-content">
        <div className="shrine-header-row">
          <div>
            <p className="shrine-eyebrow">MAGE TRIAL · 02</p>
            <h2 className="shrine-title">空手道雞反擊戰</h2>
            <p className="shrine-subtitle">
              你只會火球，牠卻有黑帶。滑鼠（或手指）是唯一的手電筒。
            </p>
          </div>
          <Moon size={34} color="var(--shrine-purple-hi)" />
        </div>
        {phase !== "result" && pityHint}
        {phase === "idle" && (
          <div className="shrine-start-card shrine-mage-intro">
            <div>
              <img
                className="shrine-npc-preview chicken-preview"
                src={ASSETS.chicken}
                alt="肌肉大腿、熱血頭帶的空手道雞"
              />
              <p>
                {settings.seconds} 秒內擊中雞 5 次。雞每移動 1.2 秒就會停下擺 0.8 秒空手道 Pose——那就是出拳時機！每次命中扣 1
                HP。先用滑鼠光圈找雞，再點擊揮拳；雞瞬移後會留下短暫殘影。觸控可拖曳光圈並點擊；聚焦雞後
                Enter 可揮拳。
              </p>
              <button className="shrine-button primary" onClick={start}>
                <Sparkles size={16} />
                開始試煉
              </button>
            </div>
          </div>
        )}
        {phase === "playing" && (
          <>
            <div className="shrine-meta-row">
              <span className="shrine-meta-item">
                <Crosshair size={15} />
                命中 <strong>{hits} / 5</strong>
              </span>
              <span className="shrine-time">
                <Timer size={15} />
                剩餘 {remaining.toFixed(1)}s
              </span>
            </div>
            <div className="shrine-progress-track">
              <div
                className="shrine-progress-fill"
                style={{ width: `${(hits / HITS_NEEDED) * 100}%` }}
              />
            </div>
            <div
              ref={arena}
              className={`shrine-mage-arena ${hitStop ? "is-hitstop" : ""}`}
              onPointerMove={move}
              onPointerDown={move}
              onClick={miss}
              style={{
                background:
                  "radial-gradient(ellipse at center,#392747,#110a18)",
              }}
            >
              {ghosts.map(g => (
                <span
                  key={g.id}
                  className="chicken-ghost"
                  aria-hidden="true"
                  style={{
                    left: `${g.x}%`,
                    top: `${g.y}%`,
                    animationDuration: `${GHOST_MS}ms`,
                  }}
                >
                  <img src={ASSETS.chicken} alt="" draggable={false} />
                </span>
              ))}
              <button
                className={`shrine-chicken karate-chicken ${hitStop ? "is-hit" : ""} ${posing ? "is-posing" : ""} ${taunting ? "is-taunting" : ""}`}
                aria-label="點擊空手道雞"
                style={{ left: `${chicken.x}%`, top: `${chicken.y}%` }}
                onClick={hit}
              >
                <img src={ASSETS.chicken} alt="空手道雞" draggable={false} />
                <span>{posing ? "喝！" : "哈！"}</span>
              </button>
              {bubbles.map(b => (
                <span
                  key={b.id}
                  className={`chicken-bubble is-${b.kind}`}
                  role="status"
                  style={{ left: `${b.x}%`, top: `${b.y}%` }}
                >
                  {b.text}
                </span>
              ))}
              {feathers.map(f => (
                <span
                  key={f.id}
                  className="chicken-feather"
                  aria-hidden="true"
                  style={
                    {
                      left: `${f.x}%`,
                      top: `${f.y}%`,
                      "--feather-angle": `${f.angle}deg`,
                      "--feather-distance": `${f.distance}px`,
                    } as React.CSSProperties
                  }
                />
              ))}
              {punch && (
                <span
                  className="punch-burst"
                  style={{ left: `${punch.x}%`, top: `${punch.y}%` }}
                >
                  命中！
                </span>
              )}
              <div
                className="shrine-darkness"
                style={{
                  background: `radial-gradient(circle ${LIGHT_RADIUS}px at ${light.x}px ${light.y}px, transparent 0%, rgba(0,0,0,.1) 40%, #000 100%)`,
                }}
              />
              <div className="shrine-mage-hud">
                <span>微弱手電筒光圈</span>
                <span>{posing ? "擺 Pose 中：快打！" : "空手道雞閃躲中"}</span>
              </div>
            </div>
            <p className="shrine-mage-tip">
              <Zap size={13} />
              每次命中：雞發出「哈！」般的叫聲，法師受到 1 點反擊傷害。
            </p>
          </>
        )}
        {phase === "result" && (
          <div className={`shrine-result ${success ? "success" : "failure"}`}>
            <h3>
              {success
                ? "雞倒下了，但黑帶還在"
                : `${settings.seconds} 秒到了。法師氣喘吁吁。`}
            </h3>
            <p>
              {success
                ? "你終於擊敗了雞。法師技能池有 1/3 機率出現一招永久傷害加倍技能。腳抽筋保底已歸零。"
                : "雞在黑暗中向你鞠躬。你仍可學到一招法師技能，但傷害減半。下次雞會腳抽筋，時間更長、動作更慢。"}
            </p>
            <div className="shrine-dialogue">
              <strong>雞：</strong>「咯咯。」（翻譯：下次記得帶夜視鏡。）
            </div>
            <div className="shrine-action-row">
              <button
                className="shrine-button primary"
                onClick={() =>
                  onComplete({
                    success,
                    damageMultiplier: success ? 1 : 0.5,
                    ...(success ? { doubleChance: 1 / 3 } : {}),
                    message: success
                      ? "擊敗空手道雞！祭壇技能池有 1/3 機率出現永久傷害加倍標記。"
                      : "沒打死雞。喘到只能把新技能的傷害練成半威力版本。",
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
