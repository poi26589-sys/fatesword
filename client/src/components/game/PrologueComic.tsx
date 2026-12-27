import { useCallback, useEffect, useState } from "react";
import { ChevronRight, FastForward, Volume2, VolumeX } from "lucide-react";
import { PROLOGUE_ACTS, type ProloguePanel } from "../../data/story.js";
import { playSfx } from "../../systems/soundEngine.js";
import { ASSETS, STORY_ART } from "./assets";
import { MangaMark, SCENES, markFor, type SceneId } from "./ComicArt";
import TypeText from "./TypeText";
import "./fx.css";
import "./prologue.css";

const SHAKE_MS = 250;

function reducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}

/** The sentence a panel types out: its speech line, else its narration. */
export function typedText(panel: ProloguePanel) {
  return panel.line || panel.narration || "";
}

export type Cursor = {
  act: number;
  /** Panel currently typing (earlier panels are finished). */
  panel: number;
  /** Panels up to this index are shown whole (click-to-complete). */
  instantTo: number;
  /** Last panel whose sentence has finished typing. */
  doneTo: number;
};

export const start = (act: number): Cursor => ({
  act,
  panel: 0,
  instantTo: reducedMotion() ? 99 : -1,
  doneTo: -1,
});

export function Panel({
  panel,
  index,
  cursor,
  onTyped,
}: {
  panel: ProloguePanel;
  index: number;
  cursor: Cursor;
  onTyped: (index: number) => void;
}) {
  const castId = (panel.cast || "demon") as SceneId;
  const Scene = SCENES[castId];
  // Painted story illustration when there is one; the SVG scene is the
  // fallback if the picture is missing (onError).
  const art = STORY_ART[castId];
  const [artFailed, setArtFailed] = useState(false);
  useEffect(() => setArtFailed(false), [art?.src]);
  const illustrated = !!art && !artFailed;
  const revealed = index <= cursor.panel;
  const speaking = index === cursor.panel;
  const done = index <= cursor.doneTo;
  const mark = markFor(panel.emote);
  const typing = (
    <TypeText
      text={typedText(panel)}
      voice={panel.voice || panel.speaker}
      running={speaking}
      instant={index <= cursor.instantTo}
      onDone={() => onTyped(index)}
    />
  );
  return (
    <article
      className={`comic-panel focus-${panel.focus || "right"} ${panel.textAt === "bottom" ? "text-bottom" : ""} ${revealed ? "is-revealed" : "is-pending"} ${speaking ? "is-speaking" : ""}`}
    >
      <span className="speed-lines" aria-hidden="true" />
      {illustrated ? (
        <div className="comic-cast comic-illustrated" data-story-art={castId}>
          <img
            src={art.src}
            alt={art.alt}
            style={{ objectPosition: art.position }}
            onError={() => setArtFailed(true)}
            draggable={false}
          />
        </div>
      ) : (
        <div className="comic-cast">{Scene && <Scene />}</div>
      )}
      {panel.sfx && revealed && (
        <span className="comic-sfx" aria-hidden="true">
          {panel.sfx}
        </span>
      )}
      <div className="comic-text">
        {panel.narration && (
          <p className="comic-caption">
            {panel.line ? panel.narration : typing}
          </p>
        )}
        {panel.line && (
          <div className="comic-bubble">
            <span className="comic-speaker">
              {panel.speaker}
              {mark && <MangaMark kind={mark} label={panel.emote} />}
            </span>
            <p>「{typing}」</p>
            {panel.aside && (
              <small className={done ? "is-shown" : ""}>{panel.aside}</small>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

/**
 * Three-act comic prologue shown before class selection. Fills the viewport
 * (100dvh) without page scroll. Lines type out panel by panel; clicking the
 * page shows the current line whole; "下一幕" advances, "跳過" skips.
 */
export default function PrologueComic({
  onFinish,
  exitLabel = "前往選擇冒險者・踏上征途",
  muted = false,
  onToggleMute,
}: {
  onFinish: () => void;
  /** The last act's button: says where the page goes from here. */
  exitLabel?: string;
  muted?: boolean;
  onToggleMute?: () => void;
}) {
  const [cursor, setCursor] = useState<Cursor>(() => start(0));
  const [shaking, setShaking] = useState(0);
  const act = PROLOGUE_ACTS[cursor.act];
  const lastPanel = act.panels.length - 1;
  const lastAct = cursor.act === PROLOGUE_ACTS.length - 1;
  const allTyped = cursor.doneTo >= lastPanel;

  const nextAct = useCallback(() => {
    if (lastAct) onFinish();
    else setCursor(start(cursor.act + 1));
  }, [lastAct, onFinish, cursor.act]);

  /** Show the line being typed in full (the next panel then carries on). */
  const completeLine = useCallback(() => {
    setCursor(c => ({ ...c, instantTo: Math.max(c.instantTo, c.panel) }));
  }, []);

  const onTyped = useCallback((index: number) => {
    setCursor(c =>
      index === c.panel && c.doneTo < index ? { ...c, doneTo: index } : c
    );
  }, []);

  // A finished line hands over to the next panel after a short beat.
  useEffect(() => {
    if (cursor.doneTo !== cursor.panel || cursor.panel >= lastPanel) return;
    const timer = window.setTimeout(
      () => setCursor(c => (c.panel === cursor.panel ? { ...c, panel: c.panel + 1 } : c)),
      cursor.instantTo >= cursor.panel ? 160 : 420
    );
    return () => window.clearTimeout(timer);
  }, [cursor.doneTo, cursor.panel, cursor.instantTo, lastPanel]);

  // Comic sound-effect words (嘩啦!! 拍!!) shake the page and flash.
  useEffect(() => {
    if (!act.panels[cursor.panel]?.sfx) return;
    playSfx("impact");
    setShaking(n => n + 1);
  }, [cursor.act, cursor.panel, act.panels]);
  const shakeOn = shaking > 0;
  useEffect(() => {
    if (!shaking) return;
    const timer = window.setTimeout(() => setShaking(0), SHAKE_MS + 40);
    return () => window.clearTimeout(timer);
  }, [shaking]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onFinish();
      else if (["ArrowRight", "Enter", " "].includes(event.key)) {
        event.preventDefault();
        if (allTyped) nextAct();
        else completeLine();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onFinish, nextAct, completeLine, allTyped]);

  return (
    <section
      className={`prologue-stage scene-${act.scene} ${shakeOn ? "fx-shake" : ""}`}
      data-testid="prologue"
      aria-label={`開場漫畫：${act.act}・${act.title}`}
      style={
        act.scene === "night"
          ? { backgroundImage: `url(${ASSETS.castle})` }
          : undefined
      }
      onClick={event => {
        if (!(event.target as Element).closest("button")) completeLine();
      }}
    >
      {shakeOn && <span className="fx-flash" key={shaking} aria-hidden="true" />}
      <header className="prologue-header">
        <div>
          <span className="prologue-act">
            PROLOGUE · {act.act} {cursor.act + 1} / {PROLOGUE_ACTS.length}
          </span>
          <h1>【{act.title}】</h1>
        </div>
        <div className="prologue-tools">
          {onToggleMute && (
            <button
              type="button"
              className="prologue-skip prologue-mute"
              onClick={onToggleMute}
              aria-label={muted ? "開啟音效" : "關閉音效"}
              title={muted ? "開啟音效" : "關閉音效"}
            >
              {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>
          )}
          <button
            type="button"
            className="prologue-skip"
            onClick={onFinish}
            aria-label={`跳過序章（${exitLabel}）`}
          >
            跳過序章 <FastForward size={15} />
          </button>
        </div>
      </header>
      <div className="prologue-panels" key={act.id}>
        {act.panels.map((panel, i) => (
          <Panel key={i} panel={panel} index={i} cursor={cursor} onTyped={onTyped} />
        ))}
      </div>
      <footer className="prologue-footer">
        <span className="prologue-dots" aria-hidden="true">
          {PROLOGUE_ACTS.map((a, i) => (
            <i key={a.id} className={i === cursor.act ? "active" : ""} />
          ))}
        </span>
        <span className="prologue-hint" aria-hidden="true">
          {allTyped ? "" : "點擊畫面：立刻顯示全句"}
        </span>
        <button
          type="button"
          className={`primary-button ${allTyped ? "is-ready" : ""}`}
          onClick={nextAct}
        >
          {lastAct ? exitLabel : "下一幕"} <ChevronRight size={17} />
        </button>
      </footer>
    </section>
  );
}
