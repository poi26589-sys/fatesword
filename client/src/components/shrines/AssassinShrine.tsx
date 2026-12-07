import { useEffect, useRef, useState } from "react";
import {
  DoorOpen,
  Heart,
  KeyRound,
  Plane,
  ShieldAlert,
  Sparkles,
  Users,
} from "lucide-react";
import { emitComicImpact } from "../game/ComicImpact";
import { ASSETS } from "../game/assets";
import {
  ASSASSIN_PITY,
  assassinTrialSettings,
  pityLayers,
  recordTrialOutcome,
} from "../../systems/shrinePity.js";
import {
  ARENA,
  DOOR,
  PARTY,
  canThrowFlyer,
  conePath,
  createParty,
  steerTo,
  stepParty,
  throwFlyer,
  type PartyState,
  type Point,
} from "../../systems/stealthParty.js";
import { playSfx } from "../../systems/soundEngine.js";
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
  /** Black-market perks carried into this trial (merchantItems.js). */
  perks?: { flyerBonus?: number; bananaPeel?: number };
  /** Consume a held item once its perk is spent. */
  onUseItem?: (key: string) => void;
};

/** Pity settings plus the 【假傳單】 bonus flyers. */
export function withFlyerBonus<T extends { flyers: number }>(settings: T, bonus = 0) {
  return bonus > 0 ? { ...settings, flyers: settings.flyers + bonus, flyerBonus: bonus } : settings;
}

type Phase = "idle" | "playing" | "settled";

export const FAIL_LINE = "你好社恐哦！！！下次重新來過！！！";
export const FLYER_LABEL = "丟出傳單：買一送一出國旅行✈️";
const HEARTBEAT_EVERY_S = 0.7;
const MOVE_KEYS: Record<string, Point> = {
  ArrowUp: { x: 0, y: -1 },
  w: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  s: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  a: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  d: { x: 1, y: 0 },
};

/** Show roughly a third of the small talk at a time so the room stays readable. */
function talking(npcId: number, time: number, lured: boolean) {
  return lured || (Math.floor(time / 2.2) + npcId) % 3 === 0;
}

export default function AssassinShrine({ onComplete, perks, onUseItem }: ShrineProps) {
  const bonusFlyers = Number(perks?.flyerBonus) || 0;
  const [phase, setPhase] = useState<Phase>("idle");
  const [settings, setSettings] = useState<
    ReturnType<typeof assassinTrialSettings> & { flyerBonus?: number }
  >(() => withFlyerBonus(assassinTrialSettings(pityLayers("assassin")), bonusFlyers));
  const [party, setParty] = useState<PartyState>(() => createParty(settings));
  const partyRef = useRef(party);
  const [aiming, setAiming] = useState(false);
  const aimingRef = useRef(false);
  const [finalResult, setFinalResult] = useState<ShrineResult | null>(null);
  const finishedRef = useRef(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const pointerRef = useRef<Point>({ ...DOOR });
  const keysRef = useRef<Record<string, boolean>>({});
  const lastBeat = useRef(-1);

  const commit = (next: PartyState) => {
    partyRef.current = next;
    setParty(next);
  };

  const setAim = (on: boolean) => {
    aimingRef.current = on;
    setAiming(on);
  };

  const finish = (result: ShrineResult) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    recordTrialOutcome("assassin", result.success);
    if (!result.success) emitComicImpact(FAIL_LINE);
    else playSfx("win");
    setFinalResult(result);
    setPhase("settled");
  };

  const startTrial = () => {
    // Re-read so a failure recorded from the developer panel applies now.
    const next = withFlyerBonus(assassinTrialSettings(pityLayers("assassin")), bonusFlyers);
    if (bonusFlyers > 0) {
      onUseItem?.("flyerBonus");
      emitComicImpact(`✈️ 阿財的假傳單 +${bonusFlyers}!!`);
    }
    setSettings(next);
    finishedRef.current = false;
    lastBeat.current = -1;
    keysRef.current = {};
    pointerRef.current = { ...DOOR };
    setAim(false);
    setFinalResult(null);
    commit(createParty(next));
    setPhase("playing");
  };

  /** Pointer position in arena units (the SVG viewBox handles letterboxing). */
  const toArena = (clientX: number, clientY: number): Point | null => {
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!svg || !ctm) return null;
    const p = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
    return { x: p.x, y: p.y };
  };

  const throwAt = (point: Point) => {
    const state = partyRef.current;
    if (!canThrowFlyer(state)) return;
    commit(throwFlyer(state, point));
    setAim(false);
    playSfx("flyer");
  };

  const onPointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    const p = toArena(event.clientX, event.clientY);
    if (!p) return;
    pointerRef.current = p;
    if (!aimingRef.current) commit(steerTo(partyRef.current, p));
  };

  const onPointerDown = (event: React.PointerEvent<SVGSVGElement>) => {
    if (event.button === 2) return; // right-click is handled by contextmenu
    const p = toArena(event.clientX, event.clientY);
    if (!p) return;
    pointerRef.current = p;
    if (aimingRef.current) throwAt(p);
    else commit(steerTo(partyRef.current, p));
  };

  const onContextMenu = (event: React.MouseEvent<SVGSVGElement>) => {
    event.preventDefault();
    const p = toArena(event.clientX, event.clientY);
    if (p) throwAt(p);
  };

  // Keyboard: WASD / arrows walk, Space throws flyers at the cursor.
  useEffect(() => {
    if (phase !== "playing") return;
    const down = (event: KeyboardEvent) => {
      if (event.key === " ") {
        event.preventDefault();
        throwAt(pointerRef.current);
        return;
      }
      if (MOVE_KEYS[event.key]) {
        keysRef.current[event.key] = true;
        event.preventDefault();
      }
    };
    const up = (event: KeyboardEvent) => {
      keysRef.current[event.key] = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [phase]);

  // Simulation loop.
  useEffect(() => {
    if (phase !== "playing") return;
    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let state = partyRef.current;
      const held = Object.entries(keysRef.current).filter(([, on]) => on);
      if (held.length) {
        const dir = held.reduce(
          (acc, [key]) => ({
            x: acc.x + (MOVE_KEYS[key]?.x ?? 0),
            y: acc.y + (MOVE_KEYS[key]?.y ?? 0),
          }),
          { x: 0, y: 0 }
        );
        state = steerTo(state, {
          x: state.player.x + dir.x * 8,
          y: state.player.y + dir.y * 8,
        });
      }
      const next = stepParty(state, dt);
      if (next.seenBy.length && next.time - lastBeat.current >= HEARTBEAT_EVERY_S) {
        lastBeat.current = next.time;
        playSfx("heartbeat");
      }
      if (!state.hasKey && next.hasKey) playSfx("gold");
      commit(next);
      if (next.status === "lost") {
        finish({
          success: false,
          closed: true,
          message: "社恐值爆表！被一圈大 E 人圍觀合照，你被請出了祭壇。",
        });
        return;
      }
      if (next.status === "won") {
        finish({
          success: true,
          message:
            "你摸走鑰匙、原路溜回門口。大 E 人還在討論機加酒，沒人發現你來過。",
        });
        return;
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [phase]);

  const seen = new Set(party.seenBy);
  const cooldown = Math.max(0, party.cooldownUntil - party.time);
  const flyerReady = canThrowFlyer(party);
  const stress = Math.round(party.stress);
  const objective = party.hasKey
    ? "階段 2 / 2：鑰匙到手！溜回亮綠光的逃生大門"
    : "階段 1 / 2：潛行到發光鑰匙持有者身後，摸走鑰匙";

  return (
    <section
      className="shrine-shell shrine-panel shrine-trial-card shrine-party-card"
      aria-label="刺客試煉：超社恐派對找鑰匙"
    >
      <div className="shrine-content">
        <div className="shrine-header-row">
          <div>
            <p className="shrine-eyebrow">ASSASSIN TRIAL · 04</p>
            <h2 className="shrine-title">超社恐派對：摸走鑰匙，原路溜回門口</h2>
            <p className="shrine-subtitle">
              別踏進大 E 人的寒暄視線；必要時丟出「買一送一出國旅行」傳單引開人群。
            </p>
          </div>
          <KeyRound aria-hidden="true" size={34} color="var(--shrine-gold)" />
        </div>

        {phase !== "settled" && settings.layers > 0 && (
          <p className="shrine-pity-hint" role="status">
            {ASSASSIN_PITY.hint}（保底 {settings.layers} 層：傳單 {settings.flyers}{" "}
            張、視線長度 −{Math.round((1 - settings.coneScale) * 100)}%）
          </p>
        )}
        {phase !== "settled" && (bonusFlyers > 0 || settings.flyerBonus) && (
          <p className="shrine-pity-hint perk-hint" role="status">
            ✈️ 黑市假傳單{phase === "idle" ? "已就位" : "生效中"}：本場傳單 +{bonusFlyers || settings.flyerBonus} 張
          </p>
        )}

        {phase === "idle" && (
          <div className="shrine-start-card shrine-party-intro">
            <div>
              <ol className="party-rules">
                <li>
                  <b>摸鑰匙：</b>移動滑鼠帶刺客走位，從背後靠近
                  <span className="gold">發光鑰匙持有者</span>就能摸走鑰匙。
                </li>
                <li>
                  <b>溜回門口：</b>拿到鑰匙後，左下的逃生大門亮起綠光，走回去就過關。
                </li>
                <li>
                  <b>躲視線：</b>
                  {settings.npcTotal} 位大 E 人面前有
                  <span className="pink">粉紅色寒暄視線</span>
                  ，踏進去社恐值狂飆，滿 100% 祭壇直接關閉。
                </li>
                <li>
                  <b>傳單誘餌（{settings.flyers} 張，冷卻 {PARTY.flyerCooldown} 秒）：</b>
                  右鍵／空白鍵在滑鼠位置丟出，或先按下方按鈕再點地板。範圍內的大 E 人會衝過去搶傳單
                  {PARTY.lureSeconds} 秒，視線全部轉向傳單！
                </li>
              </ol>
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

        {phase === "playing" && (
          <>
            <div className="shrine-meta-row party-meta">
              <span className={`shrine-meta-item party-objective ${party.hasKey ? "has-key" : ""}`}>
                {party.hasKey ? <DoorOpen size={15} /> : <KeyRound size={15} />}
                <strong>{objective}</strong>
              </span>
              <span className="shrine-meta-item">
                <Users size={15} /> 大 E 人 <strong>{party.npcs.length}</strong>
              </span>
              <span className="shrine-meta-item party-stress-label">
                <ShieldAlert size={15} color="var(--shrine-danger)" aria-hidden="true" />
                社恐值 <strong>{stress}%</strong>
              </span>
              <div
                className={`shrine-progress-track party-stress ${party.seenBy.length ? "is-seen" : ""}`}
                aria-label={`社恐值 ${stress}%`}
              >
                <div
                  className={`shrine-progress-fill ${stress >= 65 ? "is-danger" : ""}`}
                  style={{ width: `${party.stress}%` }}
                />
              </div>
            </div>
            <div className={`party-arena ${aiming ? "is-aiming" : ""} ${party.seenBy.length ? "is-seen" : ""}`}>
              <svg
                ref={svgRef}
                viewBox={`0 0 ${ARENA.w} ${ARENA.h}`}
                preserveAspectRatio="xMidYMid meet"
                role="application"
                aria-label="派對房間：移動滑鼠帶刺客走位，右鍵丟傳單"
                onPointerMove={onPointerMove}
                onPointerDown={onPointerDown}
                onContextMenu={onContextMenu}
              >
                <defs>
                  <pattern id="party-floor" width="10" height="10" patternUnits="userSpaceOnUse">
                    <rect width="10" height="10" fill="#2b1838" />
                    <rect width="5" height="5" fill="#33204a" />
                    <rect x="5" y="5" width="5" height="5" fill="#33204a" />
                  </pattern>
                  <clipPath id="party-face">
                    <circle cx="0" cy="0" r="4.6" />
                  </clipPath>
                </defs>
                <rect className="party-floor" width={ARENA.w} height={ARENA.h} fill="url(#party-floor)" />

                {/* Escape door: glows green once the key is in hand. */}
                <g className={`party-door ${party.hasKey ? "is-open" : ""}`}>
                  <circle cx={DOOR.x} cy={DOOR.y} r={PARTY.doorRadius} className="party-door-ring" />
                  <rect x={DOOR.x - 5} y={DOOR.y - 7} width={10} height={13} rx={1} />
                  <text x={DOOR.x} y={DOOR.y + 11.5} textAnchor="middle">
                    {party.hasKey ? "逃生大門" : "入口（鎖著）"}
                  </text>
                </g>

                {party.lure && (
                  <g className="party-lure">
                    <circle cx={party.lure.x} cy={party.lure.y} r={PARTY.crowdRadius + 6} className="lure-glow" />
                    <g transform={`translate(${party.lure.x} ${party.lure.y}) rotate(-12)`}>
                      <rect x={-6} y={-4} width={12} height={8} rx={0.8} className="lure-flyer" />
                      <text y={0.6} textAnchor="middle" className="lure-flyer-text">買1送1</text>
                      <text y={3.1} textAnchor="middle" className="lure-flyer-sub">機加酒✈</text>
                    </g>
                  </g>
                )}

                {party.npcs.map(npc => (
                  <path
                    key={`cone-${npc.id}`}
                    d={conePath(npc, party.coneLength)}
                    className={`party-cone ${npc.lured ? "is-lured" : ""} ${seen.has(npc.id) ? "is-seeing" : ""}`}
                  />
                ))}

                {party.npcs.map(npc => (
                  <g
                    key={npc.id}
                    className={`party-npc ${npc.isKey ? "is-key" : ""} ${npc.lured ? "is-lured" : ""}`}
                    transform={`translate(${npc.x.toFixed(2)} ${npc.y.toFixed(2)})`}
                  >
                    {npc.isKey && !party.hasKey && <circle r={7} className="key-aura" />}
                    <circle r={4} className="npc-body" />
                    <g transform={`rotate(${((npc.heading * 180) / Math.PI).toFixed(1)})`}>
                      <circle cx={2.2} cy={-1.3} r={0.9} className="npc-eye" />
                      <circle cx={2.2} cy={1.3} r={0.9} className="npc-eye" />
                    </g>
                    {npc.isKey && !party.hasKey && (
                      <text y={-5.5} textAnchor="middle" className="npc-key">🔑</text>
                    )}
                    {npc.lured && !npc.isKey && (
                      <text y={-5.2} textAnchor="middle" className="npc-heart">💕</text>
                    )}
                  </g>
                ))}

                {party.npcs
                  .filter(npc => talking(npc.id, party.time, npc.lured))
                  .map(npc => {
                    const w = npc.phrase.length * 3.1 + 4;
                    const x = Math.min(ARENA.w - w / 2 - 1, Math.max(w / 2 + 1, npc.x));
                    const y = Math.max(8, npc.y - 9);
                    return (
                      <g key={`talk-${npc.id}`} className={`party-talk ${npc.lured ? "is-hype" : ""}`}>
                        <rect x={x - w / 2} y={y - 4.2} width={w} height={5.6} rx={1.6} />
                        <text x={x} y={y + 0.4} textAnchor="middle">{npc.phrase}</text>
                      </g>
                    );
                  })}

                {/* The assassin. */}
                <g
                  className={`party-player ${seen.size ? "is-seen" : ""} ${party.hasKey ? "has-key" : ""}`}
                  transform={`translate(${party.player.x.toFixed(2)} ${party.player.y.toFixed(2)})`}
                >
                  <circle r={5.4} className="player-ring" />
                  <image
                    href={ASSETS.assassin}
                    x={-4.6}
                    y={-4.6}
                    width={9.2}
                    height={9.2}
                    clipPath="url(#party-face)"
                    preserveAspectRatio="xMidYMin slice"
                  />
                  {seen.size > 0 && (
                    <text y={-6.6} textAnchor="middle" className="player-alert">!!</text>
                  )}
                  {party.hasKey && (
                    <text x={5} y={-3.5} className="player-key">🔑</text>
                  )}
                </g>
              </svg>
            </div>
            <div className="party-controls">
              <button
                type="button"
                className={`shrine-button party-flyer-button ${aiming ? "is-aiming" : ""}`}
                disabled={!flyerReady}
                onClick={() => setAim(!aiming)}
              >
                <Plane size={15} aria-hidden="true" />
                {aiming ? "點地板丟出傳單（再按取消）" : FLYER_LABEL}
                <span className="flyer-count">
                  {party.flyersLeft} / {settings.flyers}
                  {cooldown > 0 && party.flyersLeft > 0 && ` · 冷卻 ${cooldown.toFixed(1)}s`}
                </span>
              </button>
              <span className="party-tip">
                <Heart size={12} aria-hidden="true" /> 右鍵／空白鍵：在滑鼠位置直接丟出
              </span>
            </div>
          </>
        )}

        {phase === "settled" && finalResult && (
          <div className="shrine-inline-result">
            <div
              className={`shrine-result ${finalResult.success ? "success" : "failure"}`}
            >
              {finalResult.success ? (
                <>
                  <h3>
                    <DoorOpen size={18} /> 刺客正常返回
                  </h3>
                  <p>{finalResult.message}</p>
                  <div className="shrine-dialogue">
                    <strong>大 E 人：</strong>
                    「欸剛剛那個戴兜帽的是誰？算了，日本行程誰要排！」
                  </div>
                </>
              ) : (
                <>
                  <p className="shrine-taunt">
                    你好社恐哦！！！
                    <br />
                    下次重新來過！！！
                  </p>
                  <p>{finalResult.message}</p>
                </>
              )}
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
