/**
 * Big animated skill emblems for the skill dock. Every skill gets a hand-built
 * 64×64 SVG with a heavy ink outline (American cartoon) and flat two-tone cel
 * shading; small CSS loops (glow, flicker, spin, rising particles) live in
 * skillDock.css under the `sa-*` classes. Fusions combine both materials on a
 * split two-colour medallion.
 */
import type { ReactNode } from "react";
import { SKILL_ICONS } from "./assets";

const INK = "#1a1a1a";
const K = {
  stroke: INK,
  strokeWidth: 3,
  strokeLinejoin: "round" as const,
  strokeLinecap: "round" as const,
};
const K2 = { ...K, strokeWidth: 2 };

/** Accent colour per skill: drives the card glow and medallion halves. */
export const SKILL_ACCENT: Record<string, string> = {
  slash: "#ffd84a",
  guard: "#9fb6c9",
  whirlwind: "#7fe3ff",
  resolve: "#ff6a3d",
  fireball: "#ff7a1a",
  frost: "#8fe6ff",
  magicshield: "#b48cff",
  meteor: "#ff9a3d",
  smite: "#ffe37a",
  heal: "#ffb3c7",
  sanctuary: "#ffd84a",
  judgment: "#fff07a",
  holyjudgment: "#fff7c2",
  backstab: "#e8283f",
  poison: "#b26bff",
  smoke: "#c9c3d6",
  clones: "#7a6bff",
  shadowlash: "#a64dff",
  siphon: "#c04dff",
  egg: "#fff3d6",
};

const sword = (
  <g>
    <path d="M16 48 L42 14 L47 13 L46 18 L20 52 Z" fill="#e9eef5" {...K} />
    <path d="M42 14 L47 13 L46 18 L32 36 Z" fill="#fff" />
    <path d="M12 42 L22 52" fill="none" {...K} strokeWidth={5} />
    <path d="M12 42 L22 52" fill="none" stroke="#ffce42" strokeWidth={2} />
    <path d="M16 48 L9 55" fill="none" {...K} strokeWidth={6} />
    <path d="M16 48 L9 55" fill="none" stroke="#8a4b22" strokeWidth={3} />
  </g>
);

const dagger = (flip = false) => (
  <g transform={flip ? "translate(64 0) scale(-1 1)" : undefined}>
    <path d="M14 50 L38 18 L42 16 L41 21 L18 53 Z" fill="#dfe6ee" {...K2} />
    <path d="M11 45 L20 53" fill="none" {...K} strokeWidth={4} />
    <path d="M14 50 L8 56" fill="none" {...K} strokeWidth={5} />
    <path d="M14 50 L8 56" fill="none" stroke="#3a2a4a" strokeWidth={2} />
  </g>
);

const ART: Record<string, () => ReactNode> = {
  slash: () => (
    <g>
      <path className="sa-glow" d="M8 30 Q30 4 58 18 Q34 14 14 36 Z" fill="#ffd84a" {...K2} />
      <path className="sa-glow" d="M12 30 Q30 10 52 18" fill="none" stroke="#fff" strokeWidth={2} />
      {sword}
    </g>
  ),
  guard: () => (
    <g>
      <path d="M32 6 L54 14 Q54 42 32 58 Q10 42 10 14 Z" fill="#9fb6c9" {...K} />
      <path d="M32 11 L49 17 Q49 40 32 52 Z" fill="#c9d8e6" />
      <path d="M32 6 L32 58" fill="none" {...K2} />
      {[18, 30, 42].map(y => (
        <circle key={y} cx={y === 30 ? 20 : 18} cy={y} r={2} fill={INK} />
      ))}
      <path className="sa-shine" d="M40 16 L46 18 L42 30" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" />
    </g>
  ),
  whirlwind: () => (
    <g>
      <g className="sa-spin">
        <path d="M32 10 A22 22 0 1 1 10 32" fill="none" {...K} strokeWidth={6} />
        <path d="M32 10 A22 22 0 1 1 10 32" fill="none" stroke="#7fe3ff" strokeWidth={3} />
        <path d="M32 20 A12 12 0 1 0 44 32" fill="none" {...K} strokeWidth={5} />
        <path d="M32 20 A12 12 0 1 0 44 32" fill="none" stroke="#e6fbff" strokeWidth={2} />
      </g>
      <path d="M26 38 L40 24 L43 23 L42 26 L28 40 Z" fill="#fff" {...K2} />
    </g>
  ),
  resolve: () => (
    <g>
      <path className="sa-flicker" d="M32 4 Q42 16 40 24 Q50 18 50 30 Q56 44 44 54 L20 54 Q8 44 14 30 Q14 18 24 24 Q22 14 32 4 Z" fill="#ff9a3d" {...K2} />
      <path d="M32 52 C20 44 14 36 18 28 C22 22 30 24 32 30 C34 24 42 22 46 28 C50 36 44 44 32 52 Z" fill="#e8283f" {...K} />
      <path d="M22 30 Q24 26 28 28" fill="none" stroke="#fff" strokeWidth={2.5} strokeLinecap="round" />
    </g>
  ),
  fireball: () => (
    <g>
      <path className="sa-flicker" d="M8 56 Q18 40 26 30 Q20 24 28 16 Q30 22 36 20 Q50 22 50 36 Q50 50 36 52 Q22 54 8 56 Z" fill="#ff7a1a" {...K} />
      <circle cx={38} cy={36} r={11} fill="#ffce42" {...K2} />
      <circle cx={40} cy={34} r={5} fill="#fff6c2" />
      <circle className="sa-spark" cx={52} cy={20} r={2} fill="#ffce42" />
      <circle className="sa-spark d2" cx={56} cy={30} r={1.6} fill="#ff7a1a" />
      <circle className="sa-spark d3" cx={46} cy={14} r={1.4} fill="#fff" />
    </g>
  ),
  frost: () => (
    <g>
      <circle className="sa-glow" cx={32} cy={32} r={26} fill="none" stroke="#8fe6ff" strokeWidth={3} strokeDasharray="5 5" />
      <g className="sa-spin slow">
        {[0, 60, 120].map(r => (
          <g key={r} transform={`rotate(${r} 32 32)`}>
            <path d="M32 8 L32 56 M26 14 L32 20 L38 14 M26 50 L32 44 L38 50" fill="none" {...K} strokeWidth={5} />
            <path d="M32 8 L32 56 M26 14 L32 20 L38 14 M26 50 L32 44 L38 50" fill="none" stroke="#dff8ff" strokeWidth={2} strokeLinecap="round" />
          </g>
        ))}
      </g>
      <path d="M32 26 L37 29 L37 35 L32 38 L27 35 L27 29 Z" fill="#8fe6ff" {...K2} />
    </g>
  ),
  magicshield: () => (
    <g>
      <path className="sa-glow" d="M32 4 L56 18 L56 46 L32 60 L8 46 L8 18 Z" fill="#6a3fc4" {...K} />
      <path d="M32 12 L49 22 L49 42 L32 52 L15 42 L15 22 Z" fill="#b48cff" {...K2} />
      <g className="sa-spin slow">
        <path d="M32 20 L32 44 M22 26 L42 38 M42 26 L22 38" stroke="#fff" strokeWidth={2.5} strokeLinecap="round" />
      </g>
      <circle cx={32} cy={32} r={4} fill="#fff" {...K2} />
    </g>
  ),
  meteor: () => (
    <g>
      <path className="sa-flicker" d="M4 6 L30 28 L22 36 Z" fill="#ffce42" {...K2} />
      <path className="sa-flicker" d="M14 4 L36 24 L28 30 Z" fill="#ff7a1a" {...K2} />
      <g className="sa-fall">
        <circle cx={40} cy={40} r={15} fill="#7a4a35" {...K} />
        <path d="M30 34 Q36 28 44 30" fill="none" stroke="#b07a55" strokeWidth={3} strokeLinecap="round" />
        <circle cx={44} cy={44} r={3} fill="#4a2a1f" />
        <circle cx={36} cy={46} r={2} fill="#4a2a1f" />
      </g>
    </g>
  ),
  smite: () => (
    <g>
      <rect className="sa-glow" x={24} y={0} width={16} height={64} fill="#fff4b8" opacity={0.85} />
      <path d="M27 8 L37 8 L37 22 L50 22 L50 32 L37 32 L37 56 L27 56 L27 32 L14 32 L14 22 L27 22 Z" fill="#ffd84a" {...K} />
      <path d="M29 10 L32 10 L32 54 L29 54 Z" fill="#fff7d6" />
    </g>
  ),
  heal: () => (
    <g>
      <g className="sa-flap">
        <path d="M24 30 Q6 20 4 8 Q12 14 18 12 Q10 22 24 26 Z" fill="#fff" {...K2} />
        <path d="M40 30 Q58 20 60 8 Q52 14 46 12 Q54 22 40 26 Z" fill="#fff" {...K2} />
      </g>
      <path d="M32 58 C18 48 12 38 16 30 C20 22 30 24 32 32 C34 24 44 22 48 30 C52 38 46 48 32 58 Z" fill="#ff8fb0" {...K} />
      <path d="M29 34 L35 34 L35 38 L39 38 L39 44 L35 44 L35 48 L29 48 L29 44 L25 44 L25 38 L29 38 Z" fill="#fff" {...K2} strokeWidth={1.5} />
    </g>
  ),
  sanctuary: () => (
    <g>
      <ellipse className="sa-glow" cx={32} cy={10} rx={16} ry={5} fill="none" {...K} strokeWidth={5} />
      <ellipse className="sa-glow" cx={32} cy={10} rx={16} ry={5} fill="none" stroke="#ffd84a" strokeWidth={2.5} />
      <path d="M8 56 Q8 22 32 20 Q56 22 56 56 Z" fill="#ffe9a0" opacity={0.6} {...K} />
      <path d="M16 56 Q16 30 32 28 Q48 30 48 56" fill="none" stroke="#fff" strokeWidth={2.5} strokeLinecap="round" />
      <circle className="sa-spark" cx={22} cy={40} r={1.8} fill="#fff" />
      <circle className="sa-spark d2" cx={42} cy={44} r={1.8} fill="#fff" />
    </g>
  ),
  judgment: () => (
    <g>
      <path d="M32 10 L32 54 M20 56 L44 56 M12 20 L52 20" fill="none" {...K} strokeWidth={4} />
      <path d="M12 20 L6 36 L18 36 Z M52 20 L46 36 L58 36 Z" fill="#ffd84a" {...K2} />
      <circle cx={32} cy={10} r={4} fill="#ffd84a" {...K2} />
      <path className="sa-zap" d="M36 22 L28 36 L34 36 L28 50 L42 32 L35 32 L40 22 Z" fill="#fff07a" {...K2} />
    </g>
  ),
  backstab: () => (
    <g>
      {dagger()}
      {dagger(true)}
      <path className="sa-drip" d="M32 40 Q28 46 32 50 Q36 46 32 40 Z" fill="#e8283f" {...K2} />
      <path className="sa-drip d2" d="M22 30 Q19 35 22 38 Q25 35 22 30 Z" fill="#e8283f" {...K2} strokeWidth={1.5} />
    </g>
  ),
  poison: () => (
    <g>
      {dagger()}
      <path d="M30 32 L38 21 L41 19 L40 23 L33 34 Z" fill="#b26bff" />
      <circle className="sa-bubble" cx={46} cy={30} r={4} fill="#b26bff" {...K2} />
      <circle className="sa-bubble d2" cx={52} cy={18} r={3} fill="#d9a6ff" {...K2} strokeWidth={1.5} />
      <circle className="sa-bubble d3" cx={42} cy={14} r={2.4} fill="#8a3fe0" {...K2} strokeWidth={1.5} />
    </g>
  ),
  smoke: () => (
    <g className="sa-roll">
      <circle cx={22} cy={38} r={13} fill="#c9c3d6" {...K} />
      <circle cx={40} cy={34} r={15} fill="#dcd7e6" {...K} />
      <circle cx={30} cy={22} r={11} fill="#ece8f2" {...K} />
      <path d="M12 50 L52 50" fill="none" {...K} />
      <path d="M34 16 Q38 14 40 18" fill="none" stroke="#fff" strokeWidth={2.5} strokeLinecap="round" />
    </g>
  ),
  clones: () => (
    <g>
      {[-20, 0, 20].map((r, i) => (
        <g key={r} transform={`rotate(${r} 32 52)`} opacity={i === 1 ? 1 : 0.55} className={i === 1 ? "" : "sa-ghost"}>
          <path d="M32 6 L37 22 L33 22 L33 42 L31 42 L31 22 L27 22 Z" fill="#4a4a5a" {...K2} />
          <circle cx={32} cy={48} r={4} fill="none" {...K2} />
        </g>
      ))}
      <path d="M8 58 L56 58" stroke="#7a6bff" strokeWidth={3} strokeLinecap="round" className="sa-glow" />
    </g>
  ),
  shadowlash: () => (
    <g>
      <path className="sa-whip" d="M8 54 Q18 20 34 34 Q48 48 58 10" fill="none" {...K} strokeWidth={7} />
      <path className="sa-whip" d="M8 54 Q18 20 34 34 Q48 48 58 10" fill="none" stroke="#a64dff" strokeWidth={3.5} />
      <path d="M6 52 L14 60" {...K} strokeWidth={6} />
      <circle className="sa-spark" cx={56} cy={14} r={3} fill="#2a0f3a" />
    </g>
  ),
  siphon: () => (
    <g>
      <g className="sa-spin">
        <path d="M32 32 m-24 0 a24 24 0 1 1 24 24" fill="none" {...K} strokeWidth={5} />
        <path d="M32 32 m-24 0 a24 24 0 1 1 24 24" fill="none" stroke="#c04dff" strokeWidth={2.5} />
        <path d="M32 32 m-14 0 a14 14 0 1 0 14 -14" fill="none" {...K} strokeWidth={4} />
        <path d="M32 32 m-14 0 a14 14 0 1 0 14 -14" fill="none" stroke="#e7b3ff" strokeWidth={2} />
      </g>
      <path d="M32 26 Q38 26 38 32 Q38 40 32 42 Q26 40 26 32 Q26 26 32 26 Z" fill="#2a0f3a" {...K2} />
      <circle cx={30} cy={31} r={1.4} fill="#fff" />
      <circle cx={34} cy={31} r={1.4} fill="#fff" />
    </g>
  ),
  egg: () => (
    <g className="sa-wobble">
      <path d="M32 6 Q50 8 50 36 Q50 58 32 58 Q14 58 14 36 Q14 8 32 6 Z" fill="#fff3d6" {...K} />
      <path d="M22 26 Q24 16 30 14" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" />
      <path d="M20 40 L26 36 L30 42 L36 36 L44 40" fill="none" {...K2} />
    </g>
  ),
  sparkles: () => (
    <g className="sa-glow">
      <path d="M32 4 L38 26 L60 32 L38 38 L32 60 L26 38 L4 32 L26 26 Z" fill="#ffd84a" {...K} />
    </g>
  ),
};

/** Fusion id → the two material emblems it combines. */
export const FUSION_ART: Record<string, [string, string]> = {
  flameblade: ["slash", "fireball"],
  templecross: ["slash", "smite"],
  fallenbloodyslash: ["slash", "siphon"],
  iaisatsujin: ["whirlwind", "backstab"],
  chaoscannon: ["fireball", "judgment"],
  poisonelementalarray: ["frost", "poison"],
  shadowrequiem: ["shadowlash", "clones"],
};

export function accentFor(id: string) {
  const pair = FUSION_ART[id];
  return SKILL_ACCENT[pair ? pair[0] : id] ?? "#ffd84a";
}

function fusionArt(a: string, b: string) {
  const ca = SKILL_ACCENT[a] ?? "#ffd84a";
  const cb = SKILL_ACCENT[b] ?? "#b48cff";
  return (
    <g>
      <g className="sa-spin slow">
        <path d="M32 2 A30 30 0 0 0 32 62 Z" fill={ca} />
        <path d="M32 2 A30 30 0 0 1 32 62 Z" fill={cb} />
      </g>
      <circle cx={32} cy={32} r={30} fill="none" {...K} />
      <circle cx={32} cy={32} r={23} fill="#2b1838" {...K2} />
      <g transform="translate(9 9) scale(0.55)" opacity={0.95}>
        {ART[b]?.()}
      </g>
      <g transform="translate(19 19) scale(0.62)">{ART[a]?.()}</g>
    </g>
  );
}

export function SkillArt({
  id,
  icon,
  className = "",
}: {
  id: string;
  icon?: string;
  className?: string;
}) {
  // Painted icon from the 2×2 class sheets / 3×2 fusion sheet, cropped with
  // background-size + background-position (assets.ts SKILL_ICONS).
  const sheet = SKILL_ICONS[id];
  if (sheet)
    return (
      <span
        className={`skill-art skill-art-pic ${FUSION_ART[id] ? "is-fusion" : ""} ${className}`}
        aria-hidden="true"
        data-art={`sheet:${id}`}
        style={{
          backgroundImage: `url(${sheet.src})`,
          backgroundSize: sheet.size,
          backgroundPosition: sheet.position,
        }}
      />
    );
  const pair = FUSION_ART[id];
  const body = pair
    ? fusionArt(pair[0], pair[1])
    : (ART[id] ?? ART[icon ?? ""] ?? ART.sparkles)();
  return (
    <svg
      className={`skill-art ${pair ? "is-fusion" : ""} ${className}`}
      viewBox="0 0 64 64"
      aria-hidden="true"
      data-art={pair ? "fusion" : ART[id] ? id : "fallback"}
    >
      {body}
    </svg>
  );
}
