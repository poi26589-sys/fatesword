import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  Sword,
  Shield,
  Flame,
  Snowflake,
  Heart,
  Sparkles,
  Moon,
  Wind,
  Skull,
  Crosshair,
  Swords,
  X,
  Coins,
  Dice5,
  Egg,
  Zap,
  Info,
  Link2,
} from "lucide-react";
import { SKILLS, FUSION_BY_ID } from "../../data/skills.js";
import { ANOMALIES } from "../../data/anomalies.js";
import { anomalyFor } from "../../systems/diceEngine.js";
import { MASTERY_GOAL, effectiveCooldown, isMaxLevel, masteryPassive, withPower } from "../../systems/skillStacking.js";
import { emitComicImpact } from "./ComicImpact";
import { playGradeSting, playRollResult, playSfx } from "../../systems/soundEngine.js";
import { GRADES, GRADE_BANDS, GRADE_INFO, MAX_FUMBLE_LAYERS, battleRolls, gradeOdds, type Grade } from "../../systems/rollEngine.js";
import { ASSETS } from "./assets";
import "./diceAltar.css";
import "./rollFx.css";
import "./mastery.css";
import { skillPreview } from "./skillPreview";
import { SkillArt, accentFor } from "./SkillArt";
import {
  fusionHintsForSkill,
  recipeLabel,
} from "../../systems/fusionHints.js";
export { ASSETS, avatarFor, portraitFor } from "./assets";

export const QUALITY: Record<string, { name: string; label: string }> = {
  weak: { name: "弱", label: "0～5 點 · ×0.7（0 點打空）" },
  normal: { name: "一般", label: "6～8 點 · 穩定發揮 ×1" },
  strong: { name: "強", label: "9～12 點 · 命運眷顧 ×1.5～×2" },
};
const SUITS: Record<string, string> = {
  swordsman: "♠",
  mage: "♦",
  priest: "♥",
  assassin: "♣",
};
const ICONS: Record<string, any> = {
  sword: Sword,
  slash: Sword,
  shield: Shield,
  flame: Flame,
  fire: Flame,
  snowflake: Snowflake,
  ice: Snowflake,
  heart: Heart,
  sparkles: Sparkles,
  moon: Moon,
  wind: Wind,
  skull: Skull,
  crosshair: Crosshair,
  swords: Swords,
  poison: Skull,
  dagger: Sword,
  holy: Sparkles,
  heal: Heart,
  egg: Egg,
};
export function SkillIcon({
  name,
  size = 22,
}: {
  name?: string;
  size?: number;
}) {
  const Icon = ICONS[name || ""] || Sparkles;
  return <Icon size={size} strokeWidth={2.3} />;
}

export function Die({
  value = 0,
  rolling = false,
  large = false,
}: {
  value?: number;
  rolling?: boolean;
  large?: boolean;
}) {
  const [face, setFace] = useState(value);
  useEffect(() => {
    if (!rolling) {
      setFace(value);
      return;
    }
    const timer = setInterval(() => setFace(Math.floor(Math.random() * 7)), 85);
    return () => clearInterval(timer);
  }, [rolling, value]);
  const dots: Record<number, number[]> = {
    0: [],
    1: [5],
    2: [1, 9],
    3: [1, 5, 9],
    4: [1, 3, 7, 9],
    5: [1, 3, 5, 7, 9],
    6: [1, 3, 4, 6, 7, 9],
  };
  return (
    <span
      className={`die ${rolling ? "rolling" : ""} ${large ? "large" : ""}`}
      data-face={face}
      aria-label={`骰子 ${face} 點`}
    >
      {face === 0 ? (
        <span className="zero-face">
          0<i className="zero-grin" aria-hidden="true" />
        </span>
      ) : (
        Array.from({ length: 9 }, (_, i) => (
          <i
            className={dots[face]?.includes(i + 1) ? "pip on" : "pip"}
            key={i}
          />
        ))
      )}
    </span>
  );
}

export function AnomalyBadge({
  dice,
  compact = false,
}: {
  dice?: [number, number];
  compact?: boolean;
}) {
  const anomaly = dice ? anomalyFor(dice) : null;
  if (!anomaly) return null;
  const data = ANOMALIES[anomaly];
  return (
    <span
      className={`anomaly-badge ${anomaly} ${compact ? "compact" : ""}`}
      title={data.description}
    >
      {anomaly === "egg" ? (
        <Egg size={13} />
      ) : anomaly === "divine" ? (
        <Sparkles size={13} />
      ) : (
        <Zap size={13} />
      )}
      {anomaly === "egg" ? "雙蛋黃大失敗" : data.name}
    </span>
  );
}

/** How long the dice tumble before they slam down (shrine roll and cheats). */
export const DICE_ROLL_MS = 450;
const STARDUST = Array.from({ length: 12 }, (_, i) => i);

/**
 * 即時機率分色條: F/C/B/A/S odds for the fumble layers in effect. Before a roll
 * it reads the live battle engine; once a roll lands it shows the odds that
 * roll was drawn with and lights up the grade it hit.
 */
export function RollOddsBar({ layers, hit }: { layers: number; hit?: Grade | null }) {
  const odds = gradeOdds(layers);
  return (
    <div className="roll-odds" data-testid="roll-odds" data-layers={layers}>
      <div className="roll-odds-bar" role="img" aria-label={GRADES.map(g => `${g} ${Math.round(odds[g] * 100)}%`).join("、")}>
        {GRADES.map(g =>
          odds[g] > 0 ? (
            <span
              key={g}
              className={`roll-odds-seg grade-${g} ${hit === g ? "is-hit" : ""}`}
              style={{ flexGrow: odds[g] }}
              title={`${GRADE_INFO[g].name}（${GRADE_BANDS[g][0]}～${GRADE_BANDS[g][1]} 點）`}
            >
              <b>{g}</b>
              <small>{(odds[g] * 100).toFixed(odds[g] < 0.1 ? 1 : 0)}%</small>
            </span>
          ) : null
        )}
      </div>
      <div className="roll-odds-pity" aria-label={`失手保底 ${layers} / ${MAX_FUMBLE_LAYERS} 層`}>
        <span>失手保底</span>
        {Array.from({ length: MAX_FUMBLE_LAYERS }, (_, i) => (
          <i key={i} className={i < layers ? "on" : ""} />
        ))}
        <em>
          {layers >= MAX_FUMBLE_LAYERS
            ? "滿層：本次不會擲出 F！"
            : layers > 0
              ? `高點權重 +${layers * 25}%`
              : "擲出 F 累積保底"}
        </em>
      </div>
    </div>
  );
}

export function DiceResult({
  roll,
  rolling = false,
  altar = false,
  tumbleKey = 0,
  check,
  odds = false,
}: {
  roll: any;
  rolling?: boolean;
  /** Show the 即時機率分色條 (RollEngine battle rolls). */
  odds?: boolean;
  /** A plain ability check (e.g. 洞察擲骰 ≥ 6): no skill anomalies, just pass / fail. */
  check?: { target: number };
  /** Shrine stage: crystal dice on the 命運雙骰魔法陣 with quality auras. */
  altar?: boolean;
  /** Bump to make the settled dice tumble again (a cheat rewrote the roll). */
  tumbleKey?: number;
}) {
  const shown = useRef<any>(null);
  const anomaly = roll?.dice && !check ? anomalyFor(roll.dice) : null;
  const [settledKey, setSettledKey] = useState(tumbleKey);
  const [landKey, setLandKey] = useState(0);
  const tumbling = altar && tumbleKey !== settledKey;
  const busy = rolling || tumbling;
  useEffect(() => {
    if (!tumbling) return;
    playSfx("dice");
    const timer = window.setTimeout(() => setSettledKey(tumbleKey), DICE_ROLL_MS);
    return () => window.clearTimeout(timer);
  }, [tumbling, tumbleKey]);
  useEffect(() => {
    if (!busy && roll && shown.current !== roll) {
      shown.current = roll;
      if (altar) {
        setLandKey(k => k + 1);
        playSfx("thud"); // 咚！the dice slam onto the magic circle
      }
      // Gold chord for 11–12; on 0+0 the 手滑大失敗!! impact plays the trombone.
      if (anomaly === "egg") emitComicImpact("手滑大失敗!!");
      else if (roll.grade) playGradeSting(roll.grade);
      else playRollResult(roll);
    }
  }, [busy, roll, anomaly, altar]);
  const grade: Grade | null = !busy && roll?.grade && !check ? roll.grade : null;
  const settled = !busy && roll;
  const dice = (
    <div className="dice-pair" key={altar ? landKey : undefined}>
      <Die value={roll?.dice?.[0] || 0} rolling={busy} large />
      <span className="dice-plus">+</span>
      <Die value={roll?.dice?.[1] || 0} rolling={busy} large />
    </div>
  );
  return (
    <div
      className={`dice-result ${roll?.quality || ""} ${anomaly ? `anomaly-${anomaly}` : ""} ${altar ? "dice-altar-mode" : ""} ${grade ? `grade-${grade}` : ""}`}
      data-grade={grade ?? undefined}
    >
      {odds && (
        <RollOddsBar
          layers={roll?.fumbleLayers != null ? roll.fumbleLayers : battleRolls.fumbleCount}
          hit={grade}
        />
      )}
      {altar ? (
        <div
          className={`dice-altar ${busy ? "is-rolling" : ""} ${settled ? `aura-${roll.quality}` : ""} ${landKey ? "has-landed" : ""}`}
          style={{ "--altar-art": `url("${ASSETS.diceAltar}")` } as CSSProperties}
          data-testid="dice-altar"
          data-aura={settled ? roll.quality : busy ? "rolling" : "idle"}
        >
          <span className="altar-art" aria-hidden="true" key={`shake-${landKey}`} />
          <span className="altar-ring" aria-hidden="true" />
          {busy && (
            <span className="altar-stardust" aria-hidden="true">
              {STARDUST.map(i => (
                <i key={i} style={{ "--dust-a": `${i * 30 + 8}deg`, "--dust-d": `${(i % 4) * 40}ms` } as CSSProperties} />
              ))}
            </span>
          )}
          {settled && (
            <span className="altar-aura" aria-hidden="true" key={`aura-${landKey}`}>
              {roll.quality === "weak" && <b className="aura-puff">噗嘶～</b>}
              {roll.quality === "strong" && (
                <>
                  <i className="aura-pillar" />
                  <i className="aura-bolt aura-bolt-1" />
                  <i className="aura-bolt aura-bolt-2" />
                  {STARDUST.slice(0, 8).map(i => (
                    <i key={i} className="aura-star" style={{ "--dust-a": `${i * 45}deg` } as CSSProperties} />
                  ))}
                </>
              )}
            </span>
          )}
          {dice}
        </div>
      ) : (
        dice
      )}
      <div className="result-total">
        {busy ? (
          "命運計算中…"
        ) : roll ? (
          <>
            總和 <b>{roll.total}</b>
            {grade && (
              <span className={`grade-chip grade-${grade}`} key={`g-${roll.total}-${roll.dice?.join("")}`}>
                {GRADE_INFO[grade].name}
              </span>
            )}
            {check ? (
              <span className={`quality-label ${roll.total >= check.target ? "strong" : "weak"}`}>
                {roll.total >= check.target ? "成功" : "失敗"}
              </span>
            ) : (
              <span className={`quality-label ${roll.quality}`}>
                {QUALITY[roll.quality]?.name}
              </span>
            )}
          </>
        ) : (
          "兩顆骰子，無限可能"
        )}
      </div>
      {!busy && roll && (
        <>
          {roll.pity && (
            <p className="roll-pity-note">🛡 失手保底發動：F 被命運重擲了！</p>
          )}
          {anomaly && (
            <div className="dice-anomaly">
              <AnomalyBadge dice={roll.dice} />
              <p>{ANOMALIES[anomaly].description}</p>
            </div>
          )}
          <p className="result-copy">
            {check
              ? roll.total >= check.target
                ? `檢定成功（≥ ${check.target}）`
                : `檢定失敗（< ${check.target}）`
              : anomaly === "egg"
              ? "這招被世界惡搞成「丟生雞蛋」。"
              : anomaly === "doublecast"
                ? "同調暴走！連發兩次，但小心敵人照抄。"
                : anomaly === "divine"
                  ? "骰子界的關係戶。神明連冷卻都幫你處理。"
                  : QUALITY[roll.quality]?.label}
          </p>
        </>
      )}
    </div>
  );
}

export function Modal({
  title,
  kicker,
  children,
  onClose,
  wide = false,
  portal = false,
  className = "",
}: {
  title: string;
  kicker?: string;
  children: ReactNode;
  onClose?: () => void;
  wide?: boolean;
  /** Render on document.body (full-screen, above every HUD layer). */
  portal?: boolean;
  className?: string;
}) {
  const backdrop = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const fn = (e: KeyboardEvent) => {
      // Stacked dialogs: one Esc closes only the top one.
      if (e.key !== "Escape" || !onClose || e.defaultPrevented) return;
      const open = document.querySelectorAll(".modal-backdrop");
      if (open[open.length - 1] !== backdrop.current) return;
      e.preventDefault();
      onClose();
    };
    window.addEventListener("keydown", fn);
    return () => {
      document.body.style.overflow = old;
      window.removeEventListener("keydown", fn);
    };
  }, [onClose]);
  const dialog = (
    <div ref={backdrop} className={`modal-backdrop ${portal ? "is-portal" : ""}`}>
      <section
        className={`game-modal ${wide ? "wide" : ""} ${className}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        {onClose && (
          <button
            className="modal-close icon-button"
            onClick={onClose}
            aria-label="關閉"
          >
            <X size={20} />
          </button>
        )}
        <div className="modal-heading">
          {kicker && <span className="eyebrow">{kicker}</span>}
          <h2>{title}</h2>
        </div>
        {children}
      </section>
    </div>
  );
  return portal && typeof document !== "undefined" ? createPortal(dialog, document.body) : dialog;
}

/** 熟練度: `2 / 6` while growing; the Lv.5 title and passive afterwards. */
function MasteryBar({ skill }: { skill: any }) {
  if (!SKILLS[skill.id]) return null;
  const { exp, maxExp, masteryExp, masteryUnlocked } = withPower(skill);
  const passive = masteryPassive(skill.id);
  const [value, max] = maxExp ? [exp, maxExp] : [masteryExp, MASTERY_GOAL];
  // `more` drops off on phone-sized cards.
  const [text, more] = maxExp
    ? [`${exp} / ${maxExp}`, ""]
    : masteryUnlocked
      ? ["✨ 熟練被動", `：${passive.name}`]
      : ["✨ 奧義滿級", ` ${masteryExp} / ${MASTERY_GOAL}`];
  const tip = maxExp
    ? `熟練度 ${exp} / ${maxExp}：每施放 1 次 +1，集滿立刻升級`
    : masteryUnlocked
      ? `奧義滿級・熟練被動「${passive.name}」：${passive.text}`
      : `奧義滿級：傷害不再成長，再施放 ${MASTERY_GOAL - masteryExp} 次解鎖熟練被動`;
  return (
    <span className={`mastery-bar ${maxExp ? "" : "is-max"}`} title={tip} aria-label={tip} role="img">
      <i style={{ width: `${(value / max) * 100}%` }} />
      <b>
        {text}
        {more && <span className="mastery-more">{more}</span>}
      </b>
    </span>
  );
}

export function SkillCard({
  skill,
  onClick,
  disabled = false,
  locked = false,
  index,
  selected = false,
  compact = false,
  player,
  target,
  onInspect,
  actionLabel,
  fusionHint = false,
  planning = false,
}: {
  skill: any;
  onClick?: () => void;
  disabled?: boolean;
  locked?: boolean;
  index?: number;
  selected?: boolean;
  compact?: boolean;
  player?: any;
  target?: any;
  onInspect?: () => void;
  actionLabel?: string;
  /** Show the fusion recipe line (equipped cards in the dock). */
  fusionHint?: boolean;
  /** Out-of-battle preview (獎勵卡／祭壇／黑市): permanent bonuses only. */
  planning?: boolean;
}) {
  const data = SKILLS[skill.id] || FUSION_BY_ID[skill.id] || skill;
  const q = skill.quality || "normal";
  // Same-name stacking (skillStacking.js): Lv and the goddess nap multiplier.
  const level = SKILLS[skill.id] ? Number(skill.level) || 1 : 0;
  const nap = Number(skill.napMultiplier) || 0;
  const anomaly = skill.dice ? anomalyFor(skill.dice) : null;
  const name = anomaly === "egg" ? "丟生雞蛋" : skill.name || data.name;
  const preview = skillPreview(skill, player, target, planning);
  const mastered = Boolean(SKILLS[skill.id] && isMaxLevel(skill) && skill.masteryUnlocked);
  if (compact) {
    const fusionCard = data.kind === "fusion" || skill.kind === "fusion";
    const cooling = (skill.cooldownLeft || 0) > 0;
    const blocked = disabled || locked;
    const ready = !blocked && !cooling;
    const castLabel = locked
      ? "神聖鎖定"
      : cooling
        ? `冷卻 ${skill.cooldownLeft}`
        : actionLabel || "施放";
    const EffectIcon = /傷害/.test(preview.primary)
      ? Swords
      : /回復/.test(preview.primary)
        ? Heart
        : /護盾|減傷/.test(preview.primary)
          ? Shield
          : Sparkles;
    const artId = anomaly === "egg" ? "egg" : skill.id;
    const hints =
      fusionHint && player
        ? fusionHintsForSkill(skill.id, player.skills ?? [], {
            evil: Boolean(player.evil),
          })
        : [];
    const resonant = hints.filter(h => h.complete);
    const hintText = resonant.length
      ? `已共鳴啟動【${resonant.map(h => h.name).join("／")}】`
      : hints.map(recipeLabel).join(" / ");
    return (
      <article
        className={`skill-card dock-card ${q}${mastered ? " is-mastered" : ""} ${anomaly ? `anomaly-${anomaly}` : ""} ${selected ? "selected" : ""} ${locked ? "locked" : ""} ${fusionCard ? "fusion-card" : ""} ${ready ? "is-ready" : ""} ${cooling ? "is-cooling" : ""} ${blocked ? "is-blocked" : ""} ${resonant.length ? "is-resonant" : ""}`}
        data-skill-id={skill.id}
        aria-label={`${name}技能卡`}
        style={{ "--skill-accent": accentFor(artId) } as CSSProperties}
      >
        <div className="skill-card-top">
          <span className={`quality-label ${q}`}>
            {locked ? "鎖定" : QUALITY[q]?.name}
            {!locked && !fusionCard && level > 0 && (
              <span className="skill-level"> · Lv.{level}</span>
            )}
          </span>
          {nap > 1 && (
            <span className="nap-badge" title={`機率女神睡著乘法 ×${nap}`}>
              💤×{nap}
            </span>
          )}
          <span className="dock-card-dice">
            {skill.dice
              ? `${skill.dice[0]}+${skill.dice[1]} · ×${skill.multiplier || 1}`
              : `×${skill.multiplier || 1}`}
          </span>
          <span className="dock-card-kind">
            {fusionCard ? "融合" : index !== undefined ? `[${index + 1}]` : SUITS[data.classId] || "✦"}
          </span>
          {onInspect && (
            <button
              className="skill-inspect"
              onClick={onInspect}
              aria-label={`查看${name}詳情`}
              title="完整效果與規則"
            >
              <Info size={13} />
            </button>
          )}
        </div>
        <div className="dock-card-hero">
          <SkillArt id={artId} icon={data.icon} />
          <h3 title={name}>{name}</h3>
          {anomaly && <AnomalyBadge dice={skill.dice} compact />}
        </div>
        <div
          className="skill-estimate"
          title={`${data.description} ${preview.detail}`}
        >
          <strong>
            <EffectIcon size={12} aria-hidden="true" />
            {preview.primary}
          </strong>
          <small>{preview.secondary}</small>
        </div>
        {hintText && (
          <div
            className={`dock-card-combo ${resonant.length ? "is-resonant" : ""}`}
            title={hintText}
          >
            {resonant.length ? <Sparkles size={11} /> : <Link2 size={11} />}
            <span>{hintText}</span>
          </div>
        )}
        <div className="dock-card-meta">
          <span>
            {cooling
              ? `冷卻 ${skill.cooldownLeft} 回合`
              : `CD ${SKILLS[skill.id] ? effectiveCooldown(skill) : data.cooldown || 0} · 就緒`}
          </span>
        </div>
        <MasteryBar skill={skill} />
        {(cooling || locked) && (
          <div className="dock-card-mask" aria-hidden="true">
            <b>{locked ? "鎖" : skill.cooldownLeft}</b>
            <small>{locked ? "神聖鎖定" : "回合冷卻"}</small>
          </div>
        )}
        <button
          className="skill-cast"
          onClick={onClick}
          disabled={blocked}
          aria-label={`${castLabel}：${name}`}
          title={`${castLabel}${index !== undefined ? `（快捷鍵 ${index + 1}）` : ""}`}
        >
          <span className="sr-only">{castLabel}</span>
        </button>
      </article>
    );
  }
  return (
    <button
      className={`skill-card ${q}${mastered ? " is-mastered" : ""} ${anomaly ? `anomaly-${anomaly}` : ""} ${selected ? "selected" : ""} ${locked ? "locked" : ""}`}
      onClick={onClick}
      disabled={disabled || locked}
    >
      <div className="skill-card-top">
        <span className="skill-icon">
          <SkillIcon name={anomaly === "egg" ? "egg" : data.icon} />
        </span>
        <span className="skill-suit" aria-hidden="true">
          {SUITS[data.classId] || "✦"}
        </span>
        <span className={`quality-label ${q}`}>
          {locked ? "神聖鎖定" : QUALITY[q]?.name || "融合"}
          {!locked && level > 0 && <span className="skill-level"> · Lv.{level}</span>}
        </span>
        {nap > 1 && <span className="nap-badge">💤×{nap}</span>}
        {index !== undefined && <span className="skill-key">{index + 1}</span>}
      </div>
      <h3>{anomaly === "egg" ? "丟生雞蛋" : data.name}</h3>
      <MasteryBar skill={skill} />
      {anomaly === "egg" && (
        <small className="mutated-from">
          原技能：{data.name} · 仍保留融合材料資格
        </small>
      )}
      {anomaly && <AnomalyBadge dice={skill.dice} />}
      <p>
        {anomaly === "egg"
          ? ANOMALIES.egg.description
          : data.description}
      </p>
      {anomaly && anomaly !== "egg" && (
        <p className="anomaly-description">{ANOMALIES[anomaly].description}</p>
      )}
      {player && (
        <small className="skill-preview-line" title={preview.detail}>
          {preview.primary} · {preview.secondary}
        </small>
      )}
      <div className="skill-card-bottom">
        <span>
          {skill.cooldownLeft > 0
            ? `冷卻 ${skill.cooldownLeft} 回合`
            : `冷卻 ${data.cooldown || 0}`}
        </span>
        <span>
          {anomaly === "egg"
            ? "打空 · 0 傷害"
            : skill.permanentMultiplier === 2
              ? "永久傷害 ×2"
              : skill.permanentMultiplier === 0.5
                ? "傷害減半"
                : `效力 ×${skill.multiplier || 1}`}
        </span>
      </div>
      {skill.rollHint ? (
        <small className="skill-roll">{skill.rollHint}</small>
      ) : (
        skill.dice && (
          <small className="skill-roll">
            擲骰 {skill.dice[0]} + {skill.dice[1]} = {skill.total}
          </small>
        )
      )}
    </button>
  );
}

export function Rules({ onClose }: { onClose: () => void }) {
  return (
    <Modal
      title="命運的使用說明"
      kicker="ADVENTURER'S HANDBOOK · v7"
      onClose={onClose}
      wide
    >
      <div className="rules-grid">
        <article>
          <Dice5 />
          <h3>連 0 都能擲出的世界</h3>
          <p>
            獲得或升級技能時擲兩顆獨立 0～6 骰子，共 49 種等可能結果：0 點打空、1～5
            點 ×0.7、6～8 點 ×1、9～10 點 ×1.5、11 點 ×1.8、12 點 ×2。普通攻擊與融合技每次施放都現場擲骰；治療、護盾與增益最多 ×1.5。
          </p>
        </article>
        <article>
          <Zap />
          <h3>對子，就是世界的 Bug</h3>
          <p>
            0+0 變成「丟生雞蛋」：完全打空。1+1～5+5
            每次自動施放兩次，但下回合單一存活敵人有 50% 機率偷學反放一次。6+6
            神明偏愛：每次施放回最大 HP 的 15%，30% 重置所有基礎及融合冷卻。
          </p>
        </article>
        <article>
          <Swords />
          <h3>一次行動，就是一個回合</h3>
          <p>
            選敵人，再使用技能。連發兩次也只算一次玩家行動；敵人反放不攜帶異常，避免無限照抄。燃燒、劇毒、凍結與暈眩會結算。最多裝備四招，滿格可替換。鍵盤
            1～4 使用技能。
          </p>
        </article>
        <article>
          <Sparkles />
          <h3>祭壇不保底，也不加班</h3>
          <p>
            先選職業（本職隨時可練；其他職業要有「跨職機緣」，一輪最多 3 次），並通過「該職業」的試煉：劍士＝數學題迷宮、法師＝摸黑打空手道雞、牧師＝湖中女神（限時 10 秒）、刺客＝超社恐派對（潛行躲開大
            E 人的粉紅視線、摸走鑰匙再溜回門口；右鍵／空白鍵丟「買一送一出國旅行」傳單引開人群，限 2
            張）。之後最多擲 10 次：1～3 次收手全部可選，4 次以上隨機抽 3 個；第 11
            次強制退出。最後從該職業技能中選一招。
          </p>
        </article>
        <article>
          <Sword />
          <h3>作弊，有代價</h3>
          <p>
            每次祭壇限用一次。劍士重骰一顆，30% 拍碎桌子直接退出；法師付 10 HP
            選總和 ±1；普通牧師把較小骰改成 6。邪惡牧師改為下一擲雙骰各只有
            0／6。刺客擲骰中把第 1 次複製到最新一次；收手時把第 1
            次換進指定候選欄，若第 1 次已在候選中則改用歷史最高的一次。禁忌改運需要黑市買來的【黑市灌鉛魔骰】：每顆獻祭 10 HP，強制本次雙骰擲出 11～12 點，HP 不足 11 不能用，每次祭壇限用 1 顆，與職業改運互不佔用。
          </p>
        </article>
        <article>
          <Flame />
          <h3>兩招技能，一招大事</h3>
          <p>
            裝備指定組合自動解鎖融合技，不佔四格、冷卻三回合。重劈斬＋火球術＝烈焰魔劍；冰霜新星＋塗毒匕首＝毒爆元素陣。融合技依職業基礎攻擊力計算：雙職 ×1.6、技能欄湊滿三職 ×2.6，跨到不擅長的武器會打折；材料技能升級也會一起成長。其餘配方見「融合圖鑑」。雞蛋變異仍保留原材料身份。
          </p>
        </article>
        <article>
          <Dice5 />
          <h3>招式越用越熟，女神偶爾打瞌睡</h3>
          <p>
            每施放技能 1 次，熟練度 +1，集滿 3／6／10／15 點立刻升一級，最高 Lv.5。戰鬥勝利可以學一招新技能，或從補給三選一：一招技能熟練度 +2、回復 HP、額外小金幣，打贏越強的對手補給越多。祭壇與複製卷軸拿到同名技能時直接升 1 級。蜜月營火固定出現在精英戰與 Boss 戰前，可以回血，或讓一招技能熟練度 +4。Lv.5 之後傷害不再增加，再施放 5 次會解鎖金色卡框與熟練被動。單發傷害 ≥ 28 的招式冷卻至少 1 回合。「機率女神睡著了」×1.5（20% 機會 ×2）每章最多出現一次，和雙六等高倍率合計最多 ×3（等級成長另計）。
          </p>
        </article>
        <article>
          <Heart />
          <h3>好感度、嘴遁與戰鬥道具</h3>
          <p>
            莉莉絲、別西卜、撒旦與機率女神的好感度範圍 -12～+12，會影響戰鬥、商店與結局。每場戰鬥可以「嘴遁」一次（小怪雙骰
            ≥ 8、精英 ≥ 9、關底 Boss ≥ 10，按鈕上會顯示實際成功率），成功直接獲勝，還會讓本章魔物好感度 +1（擲出雙六 +2），失敗會白白浪費回合。三章的魔物好感度分開計算（中式、西式、日式），只有目前章節的那一組有效：≥ 1 時精英降到 ≥ 8、Boss 降到 ≥ 9；≥ 3 時精英與 Boss 都降到 ≥ 8（最低門檻）；≤ -1 時門檻全部 +1。≥ 3 時魔物也會變友善，打贏偶爾多給 3 金小費。支線拿到的戰鬥道具每回合可用一個，不佔行動。
          </p>
        </article>
        <article>
          <Coins />
          <h3>黑市商人・阿財</h3>
          <p>
            只在地圖的 🛒「黑市商人・阿財」節點擺攤，每次隨機擺 3 樣商品與 3 樣禮物，可花 15 金刷新一次；每種商品一輪只能買一次。「雙刃劍專區」只在有合適商品時出現，有些要等劇情發生才上架；商品很強，但會得罪某個人，買之前先看好感度變化；有些道具也能賣給他。背包道具會顯示在金幣旁，用掉即消失。【黑市灌鉛魔骰】（30 金）是祭壇禁忌改運的唯一門票。
          </p>
        </article>
      </div>
      <div className="notice">
        <Skull size={18} />
        <p>
          牧師取回白骨後可選擇黑化，立繪自動切換：攻擊
          +15%、神聖全鎖，獲得兩暗黑救急技與額外跨職抽取。存檔留在此瀏覽器，重玩可重新選職。
        </p>
      </div>
      <button className="primary-button centered" onClick={onClose}>
        明白了，讓骰子決定
      </button>
    </Modal>
  );
}
