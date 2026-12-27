import { useEffect, useRef, useState } from "react";
import { playSfx } from "../../systems/soundEngine.js";
import { comicFx } from "../../systems/battleFx.js";
import { FX_ART } from "./assets";
import GoddessArt from "./GoddessArt";
import "./fx.css";
import "./battleFx.css";

const EVENT = "fatesword:comic-impact";
const SHAKE_MS = 250;

/** 0.25s micro-shake of the game screen (restarts if already shaking). */
function shakeScreen() {
  const root = document.querySelector<HTMLElement>('[data-testid="single-screen"]');
  if (!root) return;
  root.classList.remove("fx-shake");
  void root.offsetWidth; // restart the animation
  root.classList.add("fx-shake");
  window.setTimeout(() => root.classList.remove("fx-shake"), SHAKE_MS + 30);
}

/** Lucky words get the golden burst and the golden chord. */
function isGolden(text: string) {
  return ["神明", "冷卻", "強效", "女神睡著"].some(word => text.includes(word));
}

function soundFor(text: string) {
  if (text.includes("大失敗")) return "fail" as const;
  if (isGolden(text)) return "gold" as const;
  return "impact" as const;
}

/** UI-only effect channel: combat and shrine logic never depend on animation timing. */
export function emitComicImpact(text: string) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(EVENT, { detail: text }));
  }
}

export default function ComicImpact() {
  const [burst, setBurst] = useState<{ text: string; id: number } | null>(null);
  const sequence = useRef(0);
  useEffect(() => {
    const show = (event: Event) => {
      const text = (event as CustomEvent<string>).detail;
      if (!text) return;
      setBurst({ text, id: ++sequence.current });
      shakeScreen();
      playSfx("impact");
      const sting = soundFor(text);
      // The sting (sad trombone / golden chord) follows the thump.
      if (sting !== "impact") window.setTimeout(() => playSfx(sting), 120);
    };
    window.addEventListener(EVENT, show);
    return () => window.removeEventListener(EVENT, show);
  }, []);
  useEffect(() => {
    if (!burst) return;
    const timer = window.setTimeout(() => setBurst(null), 1700);
    return () => window.clearTimeout(timer);
  }, [burst]);
  if (!burst) return null;
  const art = comicFx(burst.text);
  const tone =
    isGolden(burst.text)
      ? "gold"
      : "chaos";
  return (
    <>
    {/* Outside the rotated burst, so position: fixed covers the viewport. */}
    <span className="fx-flash is-fixed" key={`flash-${burst.id}`} aria-hidden="true" />
    {/* 女神睡著 (×1.5 / ×2): the smug goddess sneaks in, pressing ×. */}
    {burst.text.includes("女神睡著") && (
      <GoddessArt
        key={`goddess-${burst.id}`}
        prop="calc"
        mult={burst.text.includes("×1.5") ? 1.5 : 2}
        className="comic-impact-goddess"
      />
    )}
    <div
      className={`comic-impact ${tone}`}
      role="status"
      aria-live="polite"
      key={burst.id}
    >
      <div className="comic-impact-burst" aria-hidden="true" />
      {art && <img className="comic-impact-art" data-fx={art} src={FX_ART[art]} alt="" draggable={false} />}
      <span className="comic-impact-kicker" aria-hidden="true">
        WORLD PROBABILITY BUG!
      </span>
      <strong className={burst.text.length > 14 ? "is-long" : undefined}>{burst.text}</strong>
      <span className="comic-impact-sparks" aria-hidden="true">
        ✦　◆　✦
      </span>
    </div>
    </>
  );
}
