/**
 * The mischievous Goddess (機率女神 ＆ 湖中女神), Amerime style: smooth
 * cartoon outlines, bold ink, cel shading. Smug half-lidded eyes, a cat
 * smirk, chin propped on one hand; the other hand holds a prop:
 * - "dice": two dice (prologue act 3)
 * - "calc": secretly pressing the × key on a calculator (goddess nap ×2/×3)
 * - "bone": the lake goddess holding up a perfectly ordinary bone
 * No imports from GameUI so ComicImpact can use it without a cycle.
 */
import "./goddess.css";

const INK = "#1a1a1a";
const ink = { stroke: INK, strokeWidth: 3, strokeLinejoin: "round" as const };

export type GoddessProp = "dice" | "calc" | "bone";

function Pip({ x, y }: { x: number; y: number }) {
  return <circle cx={x} cy={y} r={2.2} fill={INK} />;
}

function PropArt({ prop, mult }: { prop: GoddessProp; mult: number }) {
  if (prop === "calc")
    return (
      <g className="goddess-prop goddess-calc">
        <rect x={130} y={150} width={46} height={62} rx={7} fill="#3b3b52" {...ink} />
        <rect x={136} y={156} width={34} height={14} rx={2} fill="#c9f7c0" stroke={INK} strokeWidth={2} />
        <text x={166} y={167} textAnchor="end" className="goddess-calc-text">
          ×{mult}
        </text>
        {[0, 1, 2].map(r =>
          [0, 1, 2].map(c => (
            <rect
              key={`${r}${c}`}
              x={137 + c * 11}
              y={175 + r * 11}
              width={8}
              height={8}
              rx={2}
              fill={r === 1 && c === 2 ? "#ff6f9c" : "#f4ecff"}
              stroke={INK}
              strokeWidth={1.4}
            />
          ))
        )}
        {/* the sneaky fingertip on the × key */}
        <path className="goddess-press" d="M166 196C170 188 178 186 182 192L186 204 172 210Z" fill="#ffe3cf" {...ink} />
      </g>
    );
  if (prop === "bone")
    return (
      <g className="goddess-prop goddess-bone" transform="rotate(-24 160 150)">
        <path
          d="M146 108a8 8 0 1 1 12-6l2 82a8 8 0 1 1-6 12 8 8 0 1 1-12-6l-2-82a8 8 0 1 1 6-0Z"
          fill="#fffdf2"
          {...ink}
        />
        <path d="M152 112 154 180" stroke="#e5dcc4" strokeWidth={3} />
        <path d="M150 184C152 196 166 198 170 188L164 206 150 204Z" fill="#ffe3cf" {...ink} />
      </g>
    );
  return (
    <g className="goddess-prop goddess-dice">
      <g transform="rotate(-12 150 160)">
        <rect x={134} y={144} width={30} height={30} rx={6} fill="#fff" {...ink} />
        <Pip x={142} y={152} /> <Pip x={156} y={152} /> <Pip x={142} y={159} />
        <Pip x={156} y={159} /> <Pip x={142} y={166} /> <Pip x={156} y={166} />
      </g>
      <g transform="rotate(16 178 186)">
        <rect x={164} y={172} width={28} height={28} rx={6} fill="#fff" {...ink} />
      </g>
      <path d="M150 182C156 190 170 192 176 184L174 200 152 198Z" fill="#ffe3cf" {...ink} />
    </g>
  );
}

export default function GoddessArt({
  prop = "dice",
  mult = 2,
  className = "",
}: {
  prop?: GoddessProp;
  mult?: number;
  className?: string;
}) {
  return (
    <svg
      className={`goddess-art ${className}`}
      viewBox="0 0 200 250"
      preserveAspectRatio="xMidYMax meet"
      aria-hidden="true"
      data-goddess={prop}
    >
      {/* halo */}
      <ellipse className="goddess-halo" cx={92} cy={34} rx={46} ry={12} fill="none" stroke="#ffd84a" strokeWidth={6} />
      <ellipse cx={92} cy={34} rx={46} ry={12} fill="none" stroke={INK} strokeWidth={1.6} />
      {/* long flowing hair (back) */}
      <path
        d="M56 74C46 26 142 20 132 74L150 170C154 200 170 222 184 250H6C22 222 36 196 38 166Z"
        fill="#b57dff"
        {...ink}
      />
      <path d="M118 80 136 176C140 200 152 222 164 250H140C130 220 122 196 120 170Z" fill="#8a52e8" />
      <path d="M44 120C36 160 30 200 20 240M40 100C34 130 26 160 22 180" stroke="#d9b8ff" strokeWidth={3} fill="none" strokeLinecap="round" />
      {/* gown */}
      <path d="M48 168C54 146 132 146 138 168L156 250H30Z" fill="#fffaf0" {...ink} />
      <path d="M58 170C76 184 110 184 128 170L126 186C108 198 78 198 60 186Z" fill="#ffd84a" stroke={INK} strokeWidth={2.4} />
      <path d="M112 190 126 250H156L138 168C134 178 124 186 112 190Z" fill="#e6dcfa" />
      <path d="M94 196 86 250M104 196 112 250" stroke="#d8c8ef" strokeWidth={3} />
      {/* neck */}
      <path d="M82 128H104V150H82Z" fill="#ffe3cf" {...ink} />
      {/* face */}
      <path d="M62 88C62 56 124 56 124 88L120 112C114 134 72 134 66 112Z" fill="#ffe9d8" {...ink} />
      <path d="M108 66C122 76 124 96 118 114 112 126 104 130 98 132 110 112 114 90 108 66Z" fill="#f8cdb2" />
      {/* bangs, side-swept */}
      <path
        d="M58 96C52 54 96 40 120 56 134 66 132 86 126 98 120 82 112 74 100 72 92 84 78 90 70 86 72 94 64 100 58 96Z"
        fill="#c99bff"
        {...ink}
      />
      <path d="M78 52C92 46 108 48 118 56" stroke="#f3eeff" strokeWidth={3.4} fill="none" strokeLinecap="round" />
      {/* laurel */}
      <path d="M64 70C70 60 78 56 86 54M120 66C114 58 106 54 98 54" stroke="#4fa86a" strokeWidth={3} fill="none" />
      <ellipse cx={70} cy={64} rx={5} ry={3} fill="#7ed18e" stroke={INK} strokeWidth={1.4} transform="rotate(-40 70 64)" />
      <ellipse cx={114} cy={62} rx={5} ry={3} fill="#7ed18e" stroke={INK} strokeWidth={1.4} transform="rotate(40 114 62)" />
      {/* smug eyes: heavy flat upper lids, golden irises glancing sideways */}
      <path d="M70 98Q78 106 88 98L86 93H71Z" fill="#fff" stroke={INK} strokeWidth={1.6} />
      <path d="M100 98Q109 106 118 98L117 93H101Z" fill="#fff" stroke={INK} strokeWidth={1.6} />
      <circle cx={83} cy={98.5} r={4.4} fill="#e0a21c" stroke={INK} strokeWidth={1.2} />
      <circle cx={113} cy={98.5} r={4.4} fill="#e0a21c" stroke={INK} strokeWidth={1.2} />
      <circle cx={83.5} cy={99} r={2} fill={INK} />
      <circle cx={113.5} cy={99} r={2} fill={INK} />
      <circle cx={82} cy={97} r={1.2} fill="#fff" />
      <circle cx={112} cy={97} r={1.2} fill="#fff" />
      <path d="M68 93Q79 89 90 93M98 93Q109 89 120 93" stroke={INK} strokeWidth={3.6} fill="none" strokeLinecap="round" />
      <path d="M68 93 64 90M120 93 124 90" stroke={INK} strokeWidth={2} strokeLinecap="round" />
      {/* raised brow */}
      <path d="M70 85 84 84M102 81 116 85" stroke="#6b3fc4" strokeWidth={2.6} strokeLinecap="round" />
      {/* blush */}
      <ellipse cx={74} cy={108} rx={6} ry={3} fill="#ff9fbf" opacity={0.8} />
      <ellipse cx={114} cy={108} rx={6} ry={3} fill="#ff9fbf" opacity={0.8} />
      {/* cat smirk ":3" with a fang */}
      <path d="M86 114Q90 119 94 114Q98 119 102 114" stroke={INK} strokeWidth={2.4} fill="none" strokeLinecap="round" />
      <path d="M97 116 99 121 101 116" fill="#fff" stroke={INK} strokeWidth={1} />
      {/* chin-propping hand + arm */}
      <path d="M40 210C36 176 44 150 58 132L72 138C62 156 58 180 62 208Z" fill="#fffaf0" {...ink} />
      <path d="M60 124C66 114 80 116 82 126 80 134 70 138 62 136Z" fill="#ffe3cf" {...ink} />
      <path d="M66 122 70 116M72 122 76 115" stroke={INK} strokeWidth={1.6} strokeLinecap="round" />
      {/* other arm reaching to the prop */}
      <path d="M128 164C140 166 148 176 152 188L140 196C136 186 130 180 122 178Z" fill="#fffaf0" {...ink} />
      <PropArt prop={prop} mult={mult} />
      {/* sparkle of mischief */}
      <path className="goddess-sparkle" d="M150 60 154 70 164 74 154 78 150 88 146 78 136 74 146 70Z" fill="#fff6a8" stroke={INK} strokeWidth={1.6} />
    </svg>
  );
}
