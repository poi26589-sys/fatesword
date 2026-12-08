/**
 * Hand-drawn SVG comic art for the prologue (Amerime style: bold ink outlines,
 * flat two-tone cel shading) plus manga emotion marks that replace system
 * emoji. Pure presentational components, no state.
 */
import type { ReactNode } from "react";
import { ASSETS } from "./assets";
import GoddessArt from "./GoddessArt";

const INK = "#1a1a1a";
const ink = { stroke: INK, strokeWidth: 3, strokeLinejoin: "round" as const };

/* ------------------------------------------------------------------------ */
/* Manga emotion marks                                                       */
/* ------------------------------------------------------------------------ */

export type MarkKind = "anger" | "sweat" | "sweats" | "sparkle" | "tear" | "blush";

/** Data still stores the emoji (💢 💧 ✨ 💦 😢 ///); render it as ink art. */
const EMOJI_MARKS: Record<string, MarkKind> = {
  "💢": "anger",
  "💧": "sweat",
  "💦": "sweats",
  "✨": "sparkle",
  "😢": "tear",
  "///": "blush",
};

export function markFor(emote?: string): MarkKind | null {
  return emote ? EMOJI_MARKS[emote] ?? null : null;
}

function Drop({ x = 0, y = 0, s = 1, fill = "#7fd0ff" }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path
        d="M12 2C12 2 4 12 4 16a8 8 0 0 0 16 0C20 12 12 2 12 2Z"
        fill={fill}
        stroke={INK}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <path d="M9 15a3 3 0 0 0 2 4" stroke="#fff" strokeWidth={2} fill="none" strokeLinecap="round" />
    </g>
  );
}

export function MangaMark({
  kind,
  className = "",
  label,
}: {
  kind: MarkKind;
  className?: string;
  label?: string;
}) {
  let art: ReactNode;
  switch (kind) {
    case "anger":
      art = (
        <g stroke="#e8283f" strokeWidth={3.4} fill="none" strokeLinecap="round">
          <path d="M4 10Q10 10 10 4" />
          <path d="M14 4Q14 10 20 10" />
          <path d="M20 14Q14 14 14 20" />
          <path d="M10 20Q10 14 4 14" />
        </g>
      );
      break;
    case "sweat":
      art = <Drop />;
      break;
    case "sweats":
      art = (
        <>
          <Drop x={-1} y={2} s={0.7} />
          <Drop x={9} y={-1} s={0.62} />
        </>
      );
      break;
    case "tear":
      art = <Drop fill="#bfe9ff" />;
      break;
    case "sparkle":
      art = (
        <path
          d="M12 1L14.6 9.4 23 12 14.6 14.6 12 23 9.4 14.6 1 12 9.4 9.4Z"
          fill="#ffd84a"
          stroke={INK}
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
      );
      break;
    case "blush":
      art = (
        <g stroke="#ff4f86" strokeWidth={2.6} strokeLinecap="round">
          <path d="M5 18L9 6" />
          <path d="M11 18L15 6" />
          <path d="M17 18L21 6" />
        </g>
      );
      break;
  }
  return (
    <svg
      className={`manga-mark mark-${kind} ${className}`}
      viewBox="0 0 24 24"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {art}
    </svg>
  );
}

/* ------------------------------------------------------------------------ */
/* Shared character parts                                                    */
/* ------------------------------------------------------------------------ */

/**
 * Rugged demon king (粗獷猛男): square jaw, thick brows, stubble, spiky hair.
 * `horned` false = the ex-demon after the magic is dispelled (human skin).
 */
function DemonHead({
  smug = false,
  horned = true,
  blush = false,
}: {
  smug?: boolean;
  horned?: boolean;
  blush?: boolean;
}) {
  const skin = horned ? DEMON_SKIN : HUMAN_SKIN;
  return (
    <g>
      {/* spiky short hair (back) */}
      <path d="M-30 -4C-38 -44-10 -58 8 -54 32 -50 38 -28 31 -4Z" fill="#1a1020" {...ink} />
      {horned && (
        <g>
          <path d="M-22 -28C-46 -40-56 -64-42 -90-38 -66-26 -52-10 -42Z" fill="#f1e2bd" {...ink} />
          <path d="M22 -28C46 -40 56 -64 42 -90 38 -66 26 -52 10 -42Z" fill="#f1e2bd" {...ink} />
          <path d="M-38 -66-28 -62M-41 -54-31 -51M38 -66 28 -62M41 -54 31 -51" stroke="#c9a978" strokeWidth={3} />
        </g>
      )}
      {/* square, chiselled face */}
      <path d="M-27 -16C-27 -40 27 -40 27 -16L28 10C28 24 18 34 0 35-18 34-28 24-28 10Z" fill={skin.base} {...ink} />
      <path d="M14 -32C28 -24 29 -4 28 10 27 24 18 32 8 34 20 18 22-8 14-32Z" fill={skin.shade} />
      {/* jaw stubble */}
      <path d="M-25 10C-22 26-8 32 0 32 8 32 22 26 25 10 19 22 9 27 0 27-9 27-19 22-25 10Z" fill={skin.stubble} opacity={0.55} />
      {/* spiky bangs */}
      <path d="M-29 -12-22 -32-14 -20-8 -40 0 -22 8 -40 14 -20 22 -34 29 -12C32 -52-32 -52-29 -12Z" fill="#1a1020" {...ink} />
      {/* thick heavy brows */}
      <path d="M-23 -10-6 -6M23 -10 6 -6" stroke={INK} strokeWidth={6} strokeLinecap="round" />
      {/* narrow fierce eyes */}
      {horned ? (
        <g>
          <path d="M-21 -1-7 1-19 5Z" fill="#ffd84a" stroke={INK} strokeWidth={1.6} />
          <path d="M21 -1 7 1 19 5Z" fill="#ffd84a" stroke={INK} strokeWidth={1.6} />
        </g>
      ) : (
        <g>
          <path d="M-20 0Q-14 -3-8 1" stroke={INK} strokeWidth={2.6} fill="none" strokeLinecap="round" />
          <path d="M20 0Q14 -3 8 1" stroke={INK} strokeWidth={2.6} fill="none" strokeLinecap="round" />
          <circle cx={-13} cy={3} r={2.6} fill={INK} />
          <circle cx={13} cy={3} r={2.6} fill={INK} />
        </g>
      )}
      {/* strong nose + cheekbones */}
      <path d="M0 0 4 12-2 14" stroke={INK} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M-22 9-15 13M22 9 15 13" stroke={skin.shade} strokeWidth={2.2} strokeLinecap="round" />
      {blush && (
        <g>
          <ellipse cx={-17} cy={14} rx={7} ry={3.6} fill="#ff8fb0" opacity={0.8} />
          <ellipse cx={17} cy={14} rx={7} ry={3.6} fill="#ff8fb0" opacity={0.8} />
          <path d="M-21 17-18 11M-16 17-13 11M13 17 16 11M18 17 21 11" stroke="#e8283f" strokeWidth={1.7} strokeLinecap="round" />
        </g>
      )}
      {/* mouth: smirk or bold grin */}
      {smug ? (
        <path d="M-10 22Q2 27 13 18" stroke={INK} strokeWidth={2.8} fill="none" strokeLinecap="round" />
      ) : (
        <g>
          <path d="M-13 19Q0 29 13 19Z" fill="#fff" stroke={INK} strokeWidth={2.4} />
          <path d="M-9 21H9" stroke={INK} strokeWidth={1.2} />
        </g>
      )}
      <path d="M-2 31 2 31" stroke={INK} strokeWidth={1.6} strokeLinecap="round" />
    </g>
  );
}

/** Shared skin palettes: grey-violet demon, tanned human after the dispel. */
const DEMON_SKIN = { base: "#b9a3d3", shade: "#937ab6", stubble: "#5b4a6e" };
const HUMAN_SKIN = { base: "#e9b48a", shade: "#cf9163", stubble: "#6b4a34" };

/**
 * Bare muscular torso (top centre = base of the neck): broad shoulders,
 * pecs and a clearly drawn six-pack.
 */
function MuscleTorso({ human = false }: { human?: boolean }) {
  const skin = human ? HUMAN_SKIN : DEMON_SKIN;
  const abs = [52, 74, 96];
  return (
    <g>
      <path d="M-56 8C-36 -4 36 -4 56 8L46 70C42 100 32 126 26 150H-26C-32 126-42 100-46 70Z" fill={skin.base} {...ink} />
      <path d="M20 6C40 6 52 12 56 8L46 70C42 100 32 126 26 150H14C22 110 28 60 20 6Z" fill={skin.shade} opacity={0.6} />
      {/* pecs */}
      <path d="M-44 22C-34 44-8 46-2 30M44 22C34 44 8 46 2 30" stroke={INK} strokeWidth={2.6} fill="none" strokeLinecap="round" />
      <path d="M-38 40C-24 50-10 48-4 40M38 40C24 50 10 48 4 40" stroke={skin.shade} strokeWidth={3} fill="none" />
      {/* six-pack */}
      {abs.map((y, i) => (
        <g key={y}>
          <rect x={-21 + i} y={y} width={18 - i} height={19} rx={7} fill={skin.base} stroke={INK} strokeWidth={2.2} />
          <rect x={3} y={y} width={18 - i} height={19} rx={7} fill={skin.base} stroke={INK} strokeWidth={2.2} />
          <path d={`M${-16 + i} ${y + 5}h6M${8} ${y + 5}h6`} stroke="#fff" strokeWidth={2} strokeLinecap="round" opacity={0.7} />
        </g>
      ))}
      {/* obliques / V-line */}
      <path d="M-30 96C-26 120-16 136-8 148M30 96C26 120 16 136 8 148" stroke={INK} strokeWidth={2.2} fill="none" />
      <path d="M-12 -4H12V8H-12Z" fill={skin.base} stroke={INK} strokeWidth={2.4} />
    </g>
  );
}

/** Thick muscular arm from the shoulder (0,0) to a fist at (dx, dy). */
function MuscleArm({ d, human = false }: { d: string; human?: boolean }) {
  const skin = human ? HUMAN_SKIN : DEMON_SKIN;
  return <path d={d} fill={skin.base} {...ink} />;
}

/**
 * The pretty-boy king (美男子國王): no beard, golden swept hair, a refined
 * jaw, a tiny tilted crown, big watery "crying cat" eyes with tear drops
 * at the corners and a /// blush. Centred on the face.
 */
function KingHead({ blush = true }: { blush?: boolean }) {
  return (
    <g>
      {/* golden hair (back) */}
      <path d="M-28 -2C-36 -40-12 -52 4 -50 28 -48 36 -30 30 -2L27 10C24 -10 16 -20 0 -22-16 -20-24 -10-27 10Z" fill="#f2bd3b" {...ink} />
      {/* refined V face */}
      <path d="M-24 -12C-24 -34 24 -34 24 -12L22 8C19 22 9 29 0 30-9 29-19 22-22 8Z" fill="#ffe4cc" {...ink} />
      <path d="M12 -28C24 -20 24 -2 21 10 17 21 10 26 6 28 14 14 16-8 12-28Z" fill="#f6c6a2" />
      {/* swept bangs */}
      <path d="M-27 -8C-30 -38-6 -46 10 -42 28 -38 32 -20 27 -6 22 -18 14 -24 4 -22 0 -14-8 -10-18 -12-14 -16-16 -22-20 -18-23 -14-25 -10-27 -8Z" fill="#ffd95e" {...ink} />
      <path d="M-12 -36C0 -42 14 -40 20 -32" stroke="#fff6c0" strokeWidth={3.2} fill="none" strokeLinecap="round" />
      {/* pleading brows */}
      <path d="M-19 -6-6 -11M19 -6 6 -11" stroke="#c08a2a" strokeWidth={2.8} strokeLinecap="round" />
      {/* big watery eyes */}
      <ellipse cx={-11} cy={2} rx={6.6} ry={7.6} fill="#fff" stroke={INK} strokeWidth={2} />
      <ellipse cx={11} cy={2} rx={6.6} ry={7.6} fill="#fff" stroke={INK} strokeWidth={2} />
      <circle cx={-10.5} cy={3.5} r={4.8} fill="#3f8fd8" stroke={INK} strokeWidth={1} />
      <circle cx={10.5} cy={3.5} r={4.8} fill="#3f8fd8" stroke={INK} strokeWidth={1} />
      <circle cx={-12.5} cy={1} r={2} fill="#fff" />
      <circle cx={8.5} cy={1} r={2} fill="#fff" />
      <circle cx={-8.5} cy={6.5} r={1} fill="#fff" />
      <circle cx={12.5} cy={6.5} r={1} fill="#fff" />
      {/* brimming water line */}
      <path d="M-17 7Q-11 11-5 7M5 7Q11 11 17 7" stroke="#8fdcff" strokeWidth={2.2} fill="none" strokeLinecap="round" />
      {/* crying-cat tear drops at the outer corners */}
      <g className="comic-tear">
        <Drop x={-24} y={6} s={0.42} fill="#bfe9ff" />
        <Drop x={14} y={8} s={0.36} fill="#bfe9ff" />
      </g>
      {/* trembling pout */}
      <path d="M-5 18Q-2.5 15 0 18 2.5 15 5 18" stroke={INK} strokeWidth={2} fill="none" strokeLinecap="round" />
      {blush && (
        <g>
          <ellipse cx={-16} cy={12} rx={6} ry={3.4} fill="#ff8fb0" opacity={0.85} />
          <ellipse cx={16} cy={12} rx={6} ry={3.4} fill="#ff8fb0" opacity={0.85} />
          <path d="M-20 15-17 9M-15 15-12 9M12 15 15 9M17 15 20 9" stroke="#e8283f" strokeWidth={1.6} strokeLinecap="round" />
        </g>
      )}
      {/* tiny jewelled crown */}
      <g transform="translate(8 -42) rotate(14)">
        <path d="M-13 6-15 -9-7 -2 0 -13 7 -2 15 -9 13 6Z" fill="#ffcf3f" {...ink} />
        <circle cx={0} cy={0} r={2.4} fill="#e8283f" stroke={INK} strokeWidth={1} />
      </g>
    </g>
  );
}

/** The king's royal robe body (top centre = neck), for carry/hug scenes. */
function KingRobe() {
  return (
    <g>
      <path d="M-34 6C-30 -6 30 -6 34 6L42 120H-42Z" fill="#c0392b" {...ink} />
      <path d="M-30 10C-14 22 14 22 30 10 28 26-28 26-30 10Z" fill="#fff8ee" {...ink} />
      <path d="M-18 16h3M-4 20h3M10 18h3" stroke={INK} strokeWidth={3} strokeLinecap="round" />
      <path d="M0 24V120" stroke="#ffcf3f" strokeWidth={4} />
    </g>
  );
}

function Heart({ x, y, s = 1, delay = 0 }: { x: number; y: number; s?: number; delay?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path
        className="comic-heart"
        style={{ animationDelay: `${delay}ms` }}
        d="M0 6C-10-4-16 6-8 12L0 18 8 12C16 6 10-4 0 6Z"
        fill="#ff6f9c"
        stroke={INK}
        strokeWidth={2}
      />
    </g>
  );
}

/* ------------------------------------------------------------------------ */
/* Scenes                                                                    */
/* ------------------------------------------------------------------------ */

/** Prologue act 1, panel 1: the rugged, six-packed demon king crashes in. */
export function DemonBreakIn() {
  return (
    <svg className="comic-art" viewBox="0 0 260 300" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <g className="comic-shards">
        <path d="M10 30 70 18 64 30 14 42Z" fill="#6b4226" {...ink} />
        <path d="M200 8 252 26 246 38 196 20Z" fill="#6b4226" {...ink} />
        <path d="M30 70 48 52 54 78Z" fill="#cfe9ff" {...ink} />
        <path d="M222 70 244 58 236 88Z" fill="#cfe9ff" {...ink} />
        <path d="M14 120 30 104 34 130Z" fill="#e6f4ff" {...ink} />
        <path d="M60 10 74 2 72 20Z" fill="#cfe9ff" {...ink} />
      </g>
      {/* open cape flaring behind */}
      <path d="M130 110C56 100 10 170 0 300H260C250 170 204 100 130 110Z" fill="#2b1240" {...ink} />
      <path d="M130 124C90 130 58 196 50 300H210C202 196 170 130 130 124Z" fill="#8e1f3c" />
      {/* reaching muscular arm */}
      <MuscleArm d="M82 152C56 160 34 172 18 158L8 172C30 196 62 188 92 176Z" />
      <path d="M18 158 4 150 0 160 8 164-2 170 6 178 16 174 12 182 22 184 26 172Z" fill={DEMON_SKIN.base} {...ink} />
      {/* other fist on the hip */}
      <MuscleArm d="M182 156C204 170 210 200 196 226L182 222C190 202 186 182 172 170Z" />
      <circle cx={188} cy={228} r={11} fill={DEMON_SKIN.base} {...ink} />
      <g transform="translate(130 144)">
        <MuscleTorso />
      </g>
      {/* cape collar on the shoulders */}
      <path d="M70 150 60 122 96 142ZM190 150 200 122 164 142Z" fill="#2b1240" {...ink} />
      <path d="M96 146 106 134M164 146 154 134" stroke="#ffd84a" strokeWidth={4} strokeLinecap="round" />
      <g transform="translate(130 104)">
        <DemonHead />
      </g>
    </svg>
  );
}

/** Prologue act 1, panel 2: one muscular arm princess-carries the teary king; the other flexes. */
export function PrincessCarry() {
  return (
    <svg className="comic-art" viewBox="0 0 260 300" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <Heart x={26} y={60} s={1.2} />
      <Heart x={232} y={150} s={1.1} delay={800} />
      {/* cape behind */}
      <path d="M150 78C92 78 66 170 60 300H244C240 170 208 78 150 78Z" fill="#2b1240" {...ink} />
      <g transform="translate(150 116) scale(0.86)">
        <MuscleTorso />
      </g>
      {/* free arm flexing a biceps: "light as a feather" */}
      <MuscleArm d="M188 122C210 118 222 104 224 84L238 82C240 108 224 132 196 140Z" />
      <path d="M216 90C220 76 236 72 244 80 246 92 236 98 226 96Z" fill={DEMON_SKIN.base} {...ink} />
      <path d="M206 128C214 122 220 114 222 104" stroke={DEMON_SKIN.shade} strokeWidth={3} fill="none" />
      {/* carrying arm sweeping down and under the king's back */}
      <MuscleArm d="M112 120C88 140 72 172 76 204L94 206C92 180 102 154 124 136Z" />
      <g transform="translate(150 80) rotate(-6)">
        <DemonHead smug />
      </g>
      {/* the king, lying across the chest */}
      <g>
        {/* kicking legs + golden shoes */}
        <path d="M196 196 232 176 240 188 204 212Z" fill="#7a3aa8" {...ink} />
        <path d="M200 212 240 214 238 226 198 226Z" fill="#7a3aa8" {...ink} />
        <path d="M230 170 252 162 250 178 236 184Z" fill="#ffcf3f" {...ink} />
        <path d="M236 210 258 204 256 222 238 226Z" fill="#ffcf3f" {...ink} />
        {/* robe */}
        <path d="M70 186C90 170 180 172 206 190 214 204 204 222 186 226 150 232 100 230 78 220 66 212 64 196 70 186Z" fill="#c0392b" {...ink} />
        <path d="M84 214C120 222 160 222 196 214" stroke="#9c2a20" strokeWidth={4} fill="none" />
        <path d="M70 186C80 176 96 176 104 190 98 204 80 206 70 196Z" fill="#fff8ee" {...ink} />
        <path d="M78 186h3M88 194h3M80 198h3" stroke={INK} strokeWidth={3} strokeLinecap="round" />
        {/* hands clasped shyly at his chin */}
        <circle cx={92} cy={170} r={7} fill="#ffe4cc" {...ink} />
        <circle cx={100} cy={174} r={6} fill="#ffe4cc" {...ink} />
        <g transform="translate(62 160) rotate(-14) scale(1.15)">
          <KingHead />
        </g>
      </g>
      {/* the hand under his back */}
      <ellipse cx={86} cy={222} rx={12} ry={8} fill={DEMON_SKIN.base} {...ink} />
    </svg>
  );
}

/**
 * Prologue act 2, panel 1: the tall, cool onee-san princess. One gloved hand
 * dabs a lace handkerchief at a single acted tear; the other SLAMS the
 * abdication contract down on the table. A thin, scheming smile.
 */
export function PrincessFakeCry() {
  return (
    <svg className="comic-art" viewBox="0 0 260 300" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      {/* long straight raven hair (back) */}
      <path d="M92 96C84 30 196 30 186 96L198 262H80Z" fill="#241634" {...ink} />
      <path d="M166 70 186 96 198 262H176Z" fill="#3a2752" />
      {/* tall slender gown, deep wine */}
      <path d="M104 186C108 170 172 170 176 186L196 300H84Z" fill="#7a1638" {...ink} />
      <path d="M140 186 132 300M140 186 150 300" stroke="#5a0f29" strokeWidth={3} />
      <path d="M112 178C124 196 156 196 168 178L164 192C152 204 128 204 116 192Z" fill="#1a1020" {...ink} />
      <rect x={131} y={146} width={18} height={30} fill="#fbe0d0" {...ink} />
      {/* sharp oval face */}
      <path d="M110 104C110 70 170 70 170 104L166 128C160 150 120 150 114 128Z" fill="#fbe0d0" {...ink} />
      <path d="M156 80C170 92 170 116 164 132 160 142 152 147 146 148 158 128 160 100 156 80Z" fill="#efc1a8" />
      {/* sleek centre-parted bangs */}
      <path d="M106 112C100 64 180 64 174 112 168 94 156 84 140 80 124 84 112 94 106 112Z" fill="#241634" {...ink} />
      <path d="M140 80V96" stroke="#3a2752" strokeWidth={3} />
      {/* small tiara */}
      <path d="M124 74 130 62 140 70 150 62 156 74Z" fill="#cfd6ff" {...ink} />
      {/* sharp eyes with long liner: left squeezed in fake grief, right side-glancing */}
      <path d="M118 112Q126 106 134 112L138 108" stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round" />
      <path d="M146 108 162 106 166 102" stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round" />
      <path d="M148 109Q155 116 162 108Z" fill="#c22a4f" stroke={INK} strokeWidth={1.6} />
      <circle cx={158} cy={110} r={1.2} fill="#fff" />
      {/* arched, unimpressed brows */}
      <path d="M118 100 134 102M146 98 164 94" stroke="#241634" strokeWidth={2.8} strokeLinecap="round" />
      {/* the single performance tear */}
      <g className="comic-tear">
        <Drop x={112} y={114} s={0.7} fill="#bfe9ff" />
      </g>
      {/* red lips, one corner curled in a cold smile */}
      <path d="M130 134Q140 136 150 130" stroke="#b0163f" strokeWidth={3.4} fill="none" strokeLinecap="round" />
      <path d="M150 130 154 126" stroke={INK} strokeWidth={2} strokeLinecap="round" />
      {/* lace handkerchief pressed to the left eye */}
      <path d="M96 100C104 88 122 90 126 102 124 116 112 122 100 118 98 112 96 106 96 100Z" fill="#fff" {...ink} />
      <path d="M98 102C104 96 116 96 122 102M100 112C106 108 116 108 120 112" stroke="#d9c6e6" strokeWidth={2} strokeDasharray="2 3" fill="none" />
      <path d="M96 100 92 96M100 118 96 122M126 102 130 98" stroke={INK} strokeWidth={1.6} />
      {/* black opera-gloved arm up to the eye */}
      <path d="M84 196C70 170 74 136 92 116L104 122C92 140 90 168 98 190Z" fill="#1a1020" {...ink} />
      {/* table + the contract being slapped down */}
      <path d="M150 262H260V300H150Z" fill="#7a4a2a" {...ink} />
      <g transform="rotate(-6 210 246)">
        <rect x={170} y={226} width={84} height={44} rx={3} fill="#fff1c9" {...ink} />
        <path d="M180 240H244M180 250H236M180 260H228" stroke="#c8b07a" strokeWidth={3} strokeLinecap="round" />
      </g>
      <g className="comic-slam-hand">
        <path d="M176 186C196 196 210 214 214 232L196 238C192 222 182 208 168 200Z" fill="#1a1020" {...ink} />
        <path d="M188 232C190 222 212 220 222 228 226 238 212 246 196 244Z" fill="#1a1020" {...ink} />
      </g>
      <g className="comic-impact-lines" stroke={INK} strokeWidth={3.4} strokeLinecap="round">
        <path d="M236 206 248 192M248 226 260 218M180 214 170 204" />
      </g>
    </svg>
  );
}

/** Act 2, panel 2: a gloved hand SLAMS the abdication contract on the table. */
export function ContractSlam() {
  return (
    <svg className="comic-art" viewBox="0 0 260 300" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      {/* table */}
      <path d="M0 236H260V300H0Z" fill="#7a4a2a" {...ink} />
      <path d="M0 252H260M30 270H140M170 284H250" stroke="#5a341c" strokeWidth={3} />
      {/* contract */}
      <g transform="rotate(-5 130 160)">
        <rect x={34} y={58} width={192} height={178} rx={4} fill="#fff1c9" {...ink} />
        <rect x={26} y={46} width={208} height={18} rx={9} fill="#f3d999" {...ink} />
        <rect x={26} y={230} width={208} height={18} rx={9} fill="#f3d999" {...ink} />
        <text x={130} y={92} textAnchor="middle" className="comic-contract-title">王位自願放棄暨</text>
        <text x={130} y={114} textAnchor="middle" className="comic-contract-title">繼承權移交切結書</text>
        <path d="M54 134H206M54 148H190M54 162H200M54 176H170" stroke="#c8b07a" strokeWidth={4} strokeLinecap="round" />
        <text x={56} y={206} className="comic-contract-sign">簽名：</text>
        <path d="M98 206H168" stroke={INK} strokeWidth={2} strokeDasharray="5 4" />
        <circle cx={196} cy={198} r={17} fill="none" stroke="#d62839" strokeWidth={3} />
        <text x={196} y={204} textAnchor="middle" className="comic-contract-seal">急</text>
      </g>
      {/* impact lines */}
      <g className="comic-impact-lines" stroke={INK} strokeWidth={4} strokeLinecap="round" transform="translate(24 70)">
        <path d="M120 40 108 18M156 34 160 8M196 46 214 24M222 84 248 74M96 76 72 64" />
      </g>
      {/* gloved hand slamming down */}
      {/* lands on the body text, leaving the title readable */}
      <g className="comic-slam-hand" transform="translate(28 66)">
        <path d="M206 -90C214 -20 214 60 206 84L170 92C168 40 170 -30 168 -90Z" fill="#1a1020" {...ink} />
        <path d="M164 80C150 84 136 104 140 124 150 134 194 134 214 122 222 104 214 84 206 80Z" fill="#1a1020" {...ink} />
        <path d="M150 118C150 108 158 104 166 108M170 120C170 110 178 106 186 110M190 120C190 112 196 108 204 110" stroke="#5a4a6e" strokeWidth={2.4} fill="none" />
        <path d="M166 80H210" stroke="#c22a4f" strokeWidth={5} />
      </g>
    </svg>
  );
}

/** Prologue act 3, panel 1: the smug Goddess of Probability, dice in hand. */
export function GoddessDescends() {
  return (
    <div className="comic-goddess" aria-hidden="true">
      <span className="comic-halo" />
      <GoddessArt prop="dice" />
    </div>
  );
}

const PARTY = ["swordsman", "mage", "priest", "assassin"] as const;

/** Act 3, panel 2: the four reluctant adventurers, portraits filling the frame. */
export function PartyLineup() {
  return (
    <div className="comic-party" aria-hidden="true">
      {PARTY.map((id, i) => (
        <img
          key={id}
          src={ASSETS[id]}
          alt=""
          draggable={false}
          style={{ animationDelay: `${120 + i * 110}ms` }}
        />
      ))}
    </div>
  );
}


/* ------------------------------------------------------------------------ */
/* Ending (魔王城 true ending, test build)                                   */
/* ------------------------------------------------------------------------ */


/**
 * The ex-demon after the dispel: open casual shirt over the same
 * six-pack (top centre = base of the neck).
 */
function OpenShirt({ x = 0, y = 0 }: { x?: number; y?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <MuscleTorso human />
      {/* the shirt hangs open on both sides */}
      <path d="M-58 8C-46 -2-22 -4-14 0L-26 60-30 150H-64Z" fill="#9fd3f0" {...ink} />
      <path d="M58 8C46 -2 22 -4 14 0L26 60 30 150H64Z" fill="#9fd3f0" {...ink} />
      <path d="M-14 0-26 26-30 8ZM14 0 26 26 30 8Z" fill="#fff" stroke={INK} strokeWidth={2.2} />
      <path d="M-44 20-48 150M44 20 48 150" stroke="#7bbbe0" strokeWidth={4} />
    </g>
  );
}

/** Ending act 1: 嘭!! horns break off; a rugged, six-packed ordinary man remains. */
export function DemonTurnsHuman() {
  return (
    <svg className="comic-art" viewBox="0 0 260 300" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <g className="comic-burst">
        <path
          d="M130 130 150 40 160 116 230 50 178 130 256 140 178 156 236 232 158 176 140 270 126 180 50 246 102 160 6 150 100 128 30 56 116 112Z"
          fill="#fff9d6"
          stroke={INK}
          strokeWidth={3}
          strokeLinejoin="round"
        />
      </g>
      <g className="comic-shards">
        <path d="M34 60C20 46 18 26 30 10 32 30 40 42 54 50Z" fill="#f1e2bd" {...ink} />
        <path d="M226 64C240 50 242 30 230 14 228 34 220 46 206 54Z" fill="#f1e2bd" {...ink} />
      </g>
      <g fill="#c9a8ee" stroke={INK} strokeWidth={2.4} opacity={0.9}>
        <circle cx={40} cy={214} r={16} />
        <circle cx={28} cy={198} r={10} />
        <circle cx={224} cy={206} r={15} />
        <circle cx={238} cy={190} r={9} />
      </g>
      <OpenShirt x={130} y={146} />
      {/* scratching the back of his head, embarrassed */}
      <MuscleArm human d="M176 160C198 136 198 104 182 88L168 96C180 112 178 136 162 154Z" />
      <circle cx={176} cy={90} r={11} fill={HUMAN_SKIN.base} {...ink} />
      <g transform="translate(130 108)">
        <DemonHead horned={false} blush smug />
      </g>
    </svg>
  );
}

/** Ending act 2, panel 1: the teary pretty-boy king and the six-packed ex-demon, gazing. */
export function KingHug() {
  return (
    <svg className="comic-art" viewBox="0 0 260 300" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <Heart x={24} y={48} s={1.3} />
      <Heart x={222} y={30} s={1} delay={300} />
      <Heart x={236} y={126} s={1.2} delay={600} />
      <Heart x={12} y={150} s={0.9} delay={900} />
      <Heart x={122} y={18} s={1.1} delay={450} />
      {/* spring-bed "throne" */}
      <rect x={6} y={268} width={248} height={20} rx={6} fill="#ffb3cf" {...ink} />
      <path d="M20 288 28 296 36 288 44 296 52 288M210 288 218 296 226 288 234 296 242 288" stroke={INK} strokeWidth={2.6} fill="none" />
      {/* ex-demon (right) */}
      <OpenShirt x={176} y={128} />
      <g transform="translate(174 92) rotate(-10)">
        <DemonHead horned={false} blush smug />
      </g>
      {/* king (left), clinging */}
      <g transform="translate(82 136)">
        <KingRobe />
      </g>
      <path d="M106 160C140 150 170 160 196 176L192 192C168 180 142 176 112 180Z" fill="#c0392b" {...ink} />
      <ellipse cx={198} cy={186} rx={10} ry={8} fill="#ffe4cc" {...ink} />
      {/* his strong arm around the king's waist */}
      <MuscleArm human d="M140 186C120 196 98 200 82 194L80 208C100 216 124 212 146 202Z" />
      <g transform="translate(86 104) rotate(12)">
        <KingHead />
      </g>
    </svg>
  );
}

/** Ending act 2, panel 2: the freshly signed abdication contract flies at you. */
export function ContractToss() {
  return (
    <svg className="comic-art" viewBox="0 0 260 300" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <g className="comic-impact-lines" stroke={INK} strokeWidth={4} strokeLinecap="round">
        <path d="M8 120 40 130M14 170 44 166M20 220 50 204M230 60 204 80M246 110 214 120" />
      </g>
      <g className="comic-toss" transform="rotate(12 140 150)">
        <rect x={50} y={52} width={180} height={190} rx={4} fill="#fff1c9" {...ink} />
        <rect x={42} y={40} width={196} height={18} rx={9} fill="#f3d999" {...ink} />
        <rect x={42} y={236} width={196} height={18} rx={9} fill="#f3d999" {...ink} />
        <text x={140} y={86} textAnchor="middle" className="comic-contract-title">王位自願放棄暨</text>
        <text x={140} y={108} textAnchor="middle" className="comic-contract-title">繼承權移交切結書</text>
        <path d="M70 128H210M70 142H196M70 156H204" stroke="#c8b07a" strokeWidth={4} strokeLinecap="round" />
        <text x={72} y={196} className="comic-contract-sign">簽名：</text>
        {/* hasty royal scribble */}
        <path d="M112 196C120 176 126 206 134 186S146 200 152 184 166 204 176 188 188 198 196 192" stroke="#1d3fbf" strokeWidth={3} fill="none" strokeLinecap="round" />
        <circle cx={196} cy={220} r={14} fill="none" stroke="#d62839" strokeWidth={3} />
        <text x={196} y={226} textAnchor="middle" className="comic-contract-seal">准</text>
      </g>
      {/* the king's quill hand, mid-flick */}
      <path d="M0 300C10 262 40 246 66 252L70 268C48 268 30 282 24 300Z" fill="#c0392b" {...ink} />
      <circle cx={70} cy={258} r={11} fill="#f2c29b" {...ink} />
      <path d="M72 252 108 206 112 210 78 258Z" fill="#fff" {...ink} />
    </svg>
  );
}

export const SCENES = {
  demon: DemonBreakIn,
  purify: DemonTurnsHuman, // fallback for the true-ending purify panel
  carry: PrincessCarry,
  princess: PrincessFakeCry,
  scroll: ContractSlam,
  goddess: GoddessDescends,
  dicerules: GoddessDescends, // fallback for the dice-rules panel
  party: PartyLineup,
  human: DemonTurnsHuman,
  hug: KingHug,
  toss: ContractToss,
  coronation: PrincessFakeCry, // fallback for the true-ending coronation panel
} as const;
export type SceneId = keyof typeof SCENES;
