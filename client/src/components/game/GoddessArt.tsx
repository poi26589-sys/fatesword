/**
 * The mischievous Goddess (機率女神 ＆ 湖中女神), from the painted
 * `story/goddess-smug` illustration (hands on hips, smug grin, two giant dice).
 * A small comic badge adds what each scene needs:
 * - "dice": nothing extra, she already juggles dice (prologue act 3)
 * - "calc": a calculator showing ×1.5 / ×2 (goddess nap)
 * - "bone": the perfectly ordinary bone of the lake trial
 * Same props and class names as the old SVG, so every caller keeps working.
 * No imports from GameUI so ComicImpact can use it without a cycle.
 */
import { GODDESS_SMUG } from "./assets";
import "./goddess.css";

export type GoddessProp = "dice" | "calc" | "bone";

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
    <span className={`goddess-art goddess-pic ${className}`} aria-hidden="true" data-goddess={prop}>
      <img src={GODDESS_SMUG} alt="" draggable={false} />
      {prop === "calc" && (
        <span className="goddess-badge goddess-calc">
          <b className="goddess-calc-text">×{mult}</b>
          <small>偷按乘法</small>
        </span>
      )}
      {prop === "bone" && (
        <span className="goddess-badge goddess-bone" title="一根普通的白骨頭">
          🦴
        </span>
      )}
      <span className="goddess-sparkle" />
    </span>
  );
}
