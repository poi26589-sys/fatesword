import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronRight, Coins, Heart, RotateCcw, X } from "lucide-react";
import { ENDING_TITLE, coronationFor, endingActsFor } from "../../data/story.js";
import { CLASSES, SKILLS } from "../../data/skills.js";
import { runSummary, shareText } from "../../data/shareStats.js";
import { playSfx } from "../../systems/soundEngine.js";
import { ASSETS } from "./assets";
import { withHero } from "../../data/cast.js";
import { ENDINGS, endingLines, type EndingId } from "../../systems/endings.js";
import { BranchEnding } from "./RoyalUI";
import { QUALITY, portraitFor } from "./GameUI";
import { Panel, start, type Cursor } from "./PrologueComic";
import "./fx.css";
import "./prologue.css";
import "./ending.css";

const SHAKE_MS = 250;
/** Two comic acts, then the result card. */
export const ENDING_STEPS = endingActsFor(null).length + 1;

type Fusion = { id: string; name: string };

/** Act 3: 【完美（？）結局結算卡】 */
export function EndingCard({
  player,
  gold,
  fusions,
  onReplay,
  onClose,
  ending = "A",
  heroName = "",
  notes = [],
}: {
  player: any;
  gold: number;
  fusions: Fusion[];
  onReplay: () => void;
  onClose: () => void;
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
          <img src={player ? portraitFor(player) : ASSETS.swordsman} alt="" />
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

/**
 * The run's ending: A plays the full comic (ending on its CG), the others their own CG page.
 */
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
  if (ending !== "A")
    return (
      <BranchEnding ending={ending} heroName={props.heroName ?? ""} player={props.player}>
        <EndingCard {...props} ending={ending} />
      </BranchEnding>
    );
  return <TrueEndingComic {...props} />;
}

/**
 * 魔王城 true ending (test build). Same comic engine as the prologue:
 * lines type out, click shows the line whole, 「下一幕」 advances; sound-effect
 * words shake the page. Act 3 is the result card. Fits 100dvh, no page scroll.
 */
function TrueEndingComic({
  player,
  gold,
  fusions,
  onReplay,
  onClose,
  heroName = "",
  notes,
}: {
  player: any;
  gold: number;
  fusions: Fusion[];
  onReplay: () => void;
  onClose: () => void;
  heroName?: string;
  notes?: readonly string[];
}) {
  // 嘴遁 wins and 莉莉絲's bad mood change a few lines.
  const ENDING_ACTS = useMemo(() => endingActsFor(player), [player]);
  const [cursor, setCursor] = useState<Cursor>(() => start(0));
  const [shaking, setShaking] = useState(0);
  // Act 3 coronation panel types out on its own beside the result card.
  const [coro, setCoro] = useState<Cursor>(() => start(ENDING_ACTS.length));
  const onCoroTyped = useCallback(
    (index: number) => setCoro(c => (c.doneTo < index ? { ...c, doneTo: index } : c)),
    []
  );
  const onCard = cursor.act >= ENDING_ACTS.length;
  const act = ENDING_ACTS[Math.min(cursor.act, ENDING_ACTS.length - 1)];
  const lastPanel = act.panels.length - 1;
  const allTyped = onCard || cursor.doneTo >= lastPanel;

  const nextAct = useCallback(() => {
    if (!onCard) setCursor(start(cursor.act + 1));
  }, [onCard, cursor.act]);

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

  // 嘭!! / 抱緊!! / 刷刷!!: shake + white flash; the card gets the win chord.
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
      if (onCard) return;
      if (["ArrowRight", "Enter", " "].includes(event.key)) {
        event.preventDefault();
        if (allTyped) nextAct();
        else completeLine();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCard, nextAct, completeLine, allTyped]);

  const actLabel = onCard ? "第三幕" : act.act;
  const title = onCard ? "女王登基・全員公費出遊" : act.title;
  return (
    <section
      className={`prologue-stage ending-stage scene-${onCard ? "ending" : act.scene} ${shaking ? "fx-shake" : ""}`}
      data-testid="ending"
      data-ending-step={cursor.act}
      aria-label={`結局漫畫：${actLabel}・${title}`}
      onClick={event => {
        if ((event.target as Element).closest("button")) return;
        if (onCard) setCoro(c => ({ ...c, instantTo: 0 }));
        else completeLine();
      }}
    >
      {shaking > 0 && <span className="fx-flash ending-flash" key={shaking} aria-hidden="true" />}
      <header className="prologue-header">
        <div>
          <span className="prologue-act">
            TRUE ENDING · {actLabel} {cursor.act + 1} / {ENDING_STEPS}
          </span>
          <h1>【{title}】</h1>
        </div>
        {!onCard && (
          <div className="prologue-tools">
            <button
              type="button"
              className="prologue-skip"
              onClick={() => setCursor(start(ENDING_ACTS.length))}
              aria-label="跳到結算卡"
            >
              跳到結算 <ChevronRight size={15} />
            </button>
          </div>
        )}
      </header>
      {onCard ? (
        <div className="ending-final">
          <div className="prologue-panels ending-coronation">
            <Panel panel={coronationFor(player)} index={0} cursor={coro} onTyped={onCoroTyped} />
          </div>
          <div className="ending-card-wrap">
            <EndingCard
              player={player}
              gold={gold}
              fusions={fusions}
              onReplay={onReplay}
              onClose={onClose}
              ending="A"
              heroName={heroName}
              notes={notes}
            />
          </div>
        </div>
      ) : (
        <div className="prologue-panels" key={act.id}>
          {act.panels.map((panel, i) => (
            <Panel key={i} panel={panel} index={i} cursor={cursor} onTyped={onTyped} />
          ))}
        </div>
      )}
      <footer className="prologue-footer">
        <span className="prologue-dots" aria-hidden="true">
          {Array.from({ length: ENDING_STEPS }, (_, i) => (
            <i key={i} className={i === cursor.act ? "active" : ""} />
          ))}
        </span>
        <span className="prologue-hint" aria-hidden="true">
          {allTyped ? "" : "點擊畫面：立刻顯示全句"}
        </span>
        {!onCard && (
          <button
            type="button"
            className={`primary-button ${allTyped ? "is-ready" : ""}`}
            onClick={nextAct}
          >
            下一幕 <ChevronRight size={17} />
          </button>
        )}
      </footer>
    </section>
  );
}
