import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ChevronRight, Coins, Heart, RotateCcw, X } from "lucide-react";
import { ENDING_TITLE, endingShow, type PrologueAct, type ProloguePanel } from "../../data/story.js";
import { CLASSES, SKILLS } from "../../data/skills.js";
import { runSummary, shareText } from "../../data/shareStats.js";
import { playSfx } from "../../systems/soundEngine.js";
import { STORY_ART, avatarFor } from "./assets";
import { withHero } from "../../data/cast.js";
import { ENDINGS, endingLines, type EndingId } from "../../systems/endings.js";
import { SafeImage } from "./RoyalUI";
import { QUALITY } from "./GameUI";
import { MangaMark, markFor } from "./ComicArt";
import { start, typedText, type Cursor } from "./PrologueComic";
import TypeText from "./TypeText";
import "./fx.css";
import "./prologue.css";
import "./ending.css";

const SHAKE_MS = 250;

type Fusion = { id: string; name: string };

/** 【完美（？）結局結算卡】 */
export function EndingCard({
  player,
  gold,
  fusions,
  onReplay,
  onClose,
  onRewatch,
  ending = "A",
  heroName = "",
  notes = [],
}: {
  player: any;
  gold: number;
  fusions: Fusion[];
  onReplay: () => void;
  onClose: () => void;
  /** 🔁 Play this ending again from the top (nothing is recorded twice). */
  onRewatch?: () => void;
  ending?: EndingId;
  heroName?: string;
  /** Extra result lines (最佳調解委員會主委 …). */
  notes?: readonly string[];
}) {
  const cls = CLASSES.find((c: any) => c.id === player?.classId);
  const className = cls?.name ?? player?.name ?? "冒險者";
  const summary = runSummary(player);
  const [copied, setCopied] = useState<"" | "ok" | "fail">("");
  async function copyStats() {
    const url =
      typeof window !== "undefined"
        ? window.location.origin + import.meta.env.BASE_URL
        : "";
    const text = shareText({ className, evil: !!player?.evil, player, url, endingTitle: ENDINGS[ending].title });
    try {
      await navigator.clipboard.writeText(text);
      setCopied("ok");
    } catch {
      // Older browsers / insecure origins: fall back to a hidden textarea.
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      setCopied(ok ? "ok" : "fail");
    }
    playSfx("click");
    setTimeout(() => setCopied(""), 2600);
  }
  return (
    <article className="ending-card" data-testid="ending-card">
      <span className="ending-ribbon">{ENDINGS[ending].ribbon}</span>
      <h2 data-ending-title={ending}>
        【{ENDINGS[ending].title}】
      </h2>
      <p className="ending-sub">
        {ending === "A"
          ? withHero(`別西卜簽下《王位放棄契約書》，莉莉絲登基，全王國＋全魔界一起公費出遊。${endingLines("A", player)[3]}見證人：{hero}`, heroName)
          : withHero(endingLines(ending, player).at(-1) ?? "", heroName)}
      </p>
      {ending === "A" && <small className="ending-true-title">{ENDING_TITLE}</small>}
      {notes.map(n => (
        <p key={n} className="ending-note">{n}</p>
      ))}
      <div className="ending-stats">
        <section className="ending-hero">
          <img src={avatarFor(player ?? { classId: "swordsman" })} alt="" />
          <div>
            <small>通關職業</small>
            <strong>
              {className}
              {player?.evil && <em className="ending-evil">（暗黑覺醒）</em>}
            </strong>
            <span className="ending-gold">
              <Coins size={14} /> 剩餘金幣 {gold}
            </span>
            <span className="ending-hp">
              <Heart size={13} /> HP {player?.hp ?? 0} / {player?.maxHp ?? 0}
            </span>
          </div>
        </section>
        <section className="ending-loadout" aria-label="最終技能欄">
          <small>最終技能欄</small>
          <ul>
            {(player?.skills ?? []).map((s: any) => (
              <li key={s.id} className={`q-${s.quality}`}>
                <b>{SKILLS[s.id]?.name ?? s.displayName}</b>
                <span>
                  {QUALITY[s.quality]?.name ?? "一般"} · Lv.{Number(s.level) || 1}
                </span>
                {Number(s.napMultiplier) > 1 && (
                  <span className="nap-badge">💤×{s.napMultiplier}</span>
                )}
              </li>
            ))}
          </ul>
          <small>組合技</small>
          <p className="ending-fusions">
            {fusions.length
              ? fusions.map(f => `【${f.name}】`).join(" ")
              : "這次沒有湊出組合技——下次試試別的搭配？"}
          </p>
        </section>
      </div>
      <p className="ending-run-stats" data-testid="ending-run-stats">
        <span>⏱ 總回合 <b>{summary.turns}</b></span>
        <span>⭐ 最終等級 <b>Lv.{summary.level}</b></span>
        <span>✨ 融合技 <b>{summary.fusions}</b> 次</span>
      </p>
      <div className="ending-actions">
        <button
          type="button"
          className="secondary-button ending-copy"
          onClick={copyStats}
          data-testid="copy-stats"
        >
          📋 複製通關戰績
        </button>
        {copied && (
          <span className={`ending-copied ${copied}`} role="status">
            {copied === "ok" ? "已複製！快貼給朋友炫耀 🎉" : "複製失敗，請手動截圖分享"}
          </span>
        )}
        {onRewatch && (
          <button type="button" className="secondary-button" onClick={onRewatch} data-testid="rewatch-ending">
            🔁 再看一次結局
          </button>
        )}
        <button type="button" className="secondary-button" onClick={onClose}>
          <X size={15} /> 留在魔王城
        </button>
        <button type="button" className="primary-button is-ready" onClick={onReplay}>
          <RotateCcw size={16} /> 再玩一局（挑戰其他職業或組合技）
        </button>
      </div>
    </article>
  );
}

/** The run's ending: its acts, its CG, then the result card. */
export default function EndingComic(props: {
  player: any;
  gold: number;
  fusions: Fusion[];
  onReplay: () => void;
  onClose: () => void;
  ending?: EndingId;
  heroName?: string;
  notes?: readonly string[];
}) {
  const ending = props.ending ?? "A";
  // 「再看一次」 remounts the show: back to act 1 with fresh cursors.
  const [take, setTake] = useState(0);
  const card = <EndingCard {...props} ending={ending} onRewatch={() => setTake(n => n + 1)} />;
  return <EndingPlayer key={take} ending={ending} player={props.player} heroName={props.heroName} card={card} />;
}

/**
 * 🎬 重溫結局: an unlocked ending again, over whatever is on screen. View only:
 * it takes no run, writes no storage and awards nothing; closing it just
 * uncovers the page beneath. Without a run the standard lines are used.
 */
export function EndingReplay({ ending, heroName = "", onClose }: { ending: EndingId; heroName?: string; onClose: () => void }) {
  const [take, setTake] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    root.current?.focus();
    return () => back?.focus?.({ preventScroll: true });
  }, []);
  useEffect(() => {
    // Capture phase: Esc closes the replay, not the medal wall or codex under it.
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopImmediatePropagation();
      onClose();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);
  const actions = (
    <div className="ending-actions">
      <button type="button" className="secondary-button" onClick={() => setTake(n => n + 1)} data-testid="replay-again">
        🔁 再看一次
      </button>
      <button type="button" className="primary-button is-ready" onClick={onClose} data-testid="replay-back">
        關閉／返回
      </button>
    </div>
  );
  const info = ENDINGS[ending];
  const show = (
    <div className="ending-replay" ref={root} tabIndex={-1} role="dialog" aria-modal="true" aria-label={`重溫結局：${info.title}`} data-testid="ending-replay">
      <EndingPlayer key={take} ending={ending} heroName={heroName} closing={actions} />
      <button type="button" className="ending-replay-close" onClick={onClose} aria-label="關閉重溫結局" data-testid="replay-close">
        <X size={18} /> 關閉
      </button>
    </div>
  );
  return typeof document === "undefined" ? show : createPortal(show, document.body);
}

/** One line of an act: narration box and/or speech bubble, typed out in turn. */
function StoryLine({ line, index, cursor, onTyped }: { line: ProloguePanel; index: number; cursor: Cursor; onTyped: (index: number) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const speaking = index === cursor.panel;
  // Short phones: keep the line being typed in view.
  useEffect(() => {
    if (speaking) box.current?.scrollIntoView({ block: "nearest" });
  }, [speaking]);
  const mark = markFor(line.emote);
  const typing = (
    <TypeText
      text={typedText(line)}
      voice={line.voice || line.speaker}
      running={speaking}
      instant={index <= cursor.instantTo}
      onDone={() => onTyped(index)}
    />
  );
  return (
    <div ref={box} className={`ending-line ${index <= cursor.panel ? "" : "is-pending"}`}>
      {line.narration && <p className="comic-caption">{line.line ? line.narration : typing}</p>}
      {line.line && (
        <div className="comic-bubble">
          <span className="comic-speaker">
            {line.speaker}
            {mark && <MangaMark kind={mark} label={line.emote} />}
          </span>
          <p>「{typing}」</p>
        </div>
      )}
    </div>
  );
}

/** One act: the whole 16:9 picture, its lines underneath so no face is covered. */
function StoryScene({ act, cursor, onTyped }: { act: PrologueAct; cursor: Cursor; onTyped: (index: number) => void }) {
  const art = STORY_ART[act.art!];
  const sfx = act.panels[cursor.panel]?.sfx ?? act.panels[0].sfx;
  return (
    <div className="ending-scene" data-story-act={act.id}>
      <figure className="ending-picture">
        <SafeImage src={art.src} alt={art.alt} />
        {sfx && (
          <span className="comic-sfx" aria-hidden="true">
            {sfx}
          </span>
        )}
      </figure>
      <div className={`ending-lines has-${act.panels.length}`}>
        {act.panels.map((line, i) => (
          <StoryLine key={i} line={line} index={i} cursor={cursor} onTyped={onTyped} />
        ))}
      </div>
    </div>
  );
}

/**
 * Plays any ending (data/story.js endingShow): one picture per act, the
 * ending's own CG last. Same engine as the prologue:
 * lines type out, a click shows the line whole, 「下一幕」 advances, sound-effect
 * words shake the page. After the last CG a run gets `card` (the result
 * card); 重溫結局 passes `closing` (its buttons) and ends on that CG.
 * Fits 100dvh, no page scroll.
 */
function EndingPlayer({
  ending,
  player = null,
  heroName = "",
  card,
  closing,
}: {
  ending: EndingId;
  player?: any;
  heroName?: string;
  card?: ReactNode;
  closing?: ReactNode;
}) {
  // 嘴遁 wins, sunglasses and 莉莉絲's bad mood change a few lines.
  const acts = useMemo(() => endingShow(ending, player, heroName), [ending, player, heroName]);
  const [cursor, setCursor] = useState<Cursor>(() => start(0));
  const [shaking, setShaking] = useState(0);
  const finalStep = card ? acts.length : acts.length - 1;
  const onCard = cursor.act >= acts.length;
  const act = acts[Math.min(cursor.act, acts.length - 1)];
  const atEnd = cursor.act >= finalStep;
  const lastPanel = act.panels.length - 1;
  const allTyped = onCard || cursor.doneTo >= lastPanel;

  const nextAct = useCallback(() => {
    if (!atEnd) setCursor(start(cursor.act + 1));
  }, [atEnd, cursor.act]);

  const completeLine = useCallback(() => {
    setCursor(c => ({ ...c, instantTo: Math.max(c.instantTo, c.panel) }));
  }, []);

  const onTyped = useCallback((index: number) => {
    setCursor(c => (index === c.panel && c.doneTo < index ? { ...c, doneTo: index } : c));
  }, []);

  useEffect(() => {
    if (onCard || cursor.doneTo !== cursor.panel || cursor.panel >= lastPanel) return;
    const timer = window.setTimeout(
      () => setCursor(c => (c.panel === cursor.panel ? { ...c, panel: c.panel + 1 } : c)),
      cursor.instantTo >= cursor.panel ? 160 : 420
    );
    return () => window.clearTimeout(timer);
  }, [onCard, cursor.doneTo, cursor.panel, cursor.instantTo, lastPanel]);

  // Fetch the next picture early, so 「下一幕」 never shows an empty frame.
  useEffect(() => {
    const next = acts[cursor.act + 1]?.art;
    if (next) new Image().src = STORY_ART[next].src;
  }, [acts, cursor.act]);

  // 嘭!! / 刷刷!! / 喀嚓!!: shake + white flash; the card gets the win chord.
  useEffect(() => {
    if (onCard) {
      playSfx("win");
      return;
    }
    if (!act.panels[cursor.panel]?.sfx) return;
    playSfx("impact");
    setShaking(n => n + 1);
  }, [onCard, cursor.act, cursor.panel, act.panels]);
  useEffect(() => {
    if (!shaking) return;
    const timer = window.setTimeout(() => setShaking(0), SHAKE_MS + 40);
    return () => window.clearTimeout(timer);
  }, [shaking]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // A focused button of the page itself keeps its own Enter / Space.
      if (onCard || (event.target as Element | null)?.closest?.(".ending-stage button, .ending-replay button")) return;
      if (["ArrowRight", "Enter", " "].includes(event.key)) {
        event.preventDefault();
        if (allTyped) nextAct();
        else completeLine();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCard, nextAct, completeLine, allTyped]);

  const label = onCard ? "結算" : acts.length > 1 ? `${act.act} ${cursor.act + 1} / ${acts.length}` : "";
  const title = !onCard ? act.title : ending === "A" ? "女王登基・全員公費出遊" : ENDINGS[ending].title;
  return (
    <section
      className={`prologue-stage ending-stage scene-${onCard ? "ending" : act.scene} ${shaking ? "fx-shake" : ""}`}
      data-testid="ending"
      data-ending={ending}
      data-ending-step={cursor.act}
      aria-label={`結局漫畫：${label}・${title}`}
      onClick={event => {
        if (!onCard && !(event.target as Element).closest("button")) completeLine();
      }}
    >
      {shaking > 0 && <span className="fx-flash ending-flash" key={shaking} aria-hidden="true" />}
      <header className="prologue-header">
        <div>
          <span className="prologue-act">{[ENDINGS[ending].ribbon, label].filter(Boolean).join(" · ")}</span>
          <h1>【{title}】</h1>
        </div>
        {!atEnd && (
          <div className="prologue-tools">
            <button type="button" className="prologue-skip" onClick={() => setCursor(start(finalStep))}>
              {card ? "跳到結算" : ending === "A" ? "跳到總合照" : "跳到最後一幕"} <ChevronRight size={15} />
            </button>
          </div>
        )}
      </header>
      {onCard ? (
        <div className="ending-card-wrap">{card}</div>
      ) : (
        <StoryScene key={act.id} act={act} cursor={cursor} onTyped={onTyped} />
      )}
      <footer className="prologue-footer">
        <span className="prologue-dots" aria-hidden="true">
          {!onCard && acts.length > 1 && acts.map((a, i) => <i key={a.id} className={i === cursor.act ? "active" : ""} />)}
        </span>
        <span className="prologue-hint" aria-hidden="true">
          {allTyped ? "" : "點擊畫面：立刻顯示全句"}
        </span>
        {!atEnd && (
          <button type="button" className={`primary-button ${allTyped ? "is-ready" : ""}`} onClick={nextAct}>
            {cursor.act === acts.length - 1 ? "看結算" : "下一幕"} <ChevronRight size={17} />
          </button>
        )}
        {atEnd && closing}
      </footer>
    </section>
  );
}
