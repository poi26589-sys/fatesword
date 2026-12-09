/**
 * v1.0 royal UI: the top-bar 好感度 panel, the romance pop-ups, the
 * 📜 皇家設定集 codex, branch endings and a fail-safe <img>.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CAST, CAST_IDS, withHero, type CastId } from "../../data/cast.js";
import { affinityStage, type Romance } from "../../systems/affinity.js";
import { ENDINGS, type EndingId } from "../../systems/endings.js";
import { CODEX_CHARACTERS, CODEX_HONEYMOON_CG, VFX_HEART_ATTACK } from "./assets";
import { Modal } from "./GameUI";
import "./royal.css";

const BASE = import.meta.env?.BASE_URL ?? "/";

/**
 * An <img> that turns into a labelled placeholder if the file is missing,
 * so an art slot never shows a broken-image icon.
 */
export function SafeImage({
  src,
  alt,
  className = "",
  label,
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
  label?: string;
}) {
  const [broken, setBroken] = useState(!src);
  useEffect(() => setBroken(!src), [src]);
  if (broken)
    return (
      <div className={`safe-image-fallback ${className}`} role="img" aria-label={alt} data-fallback>
        <span aria-hidden="true">🖼️</span>
        <small>{label ?? "插畫繪製中，敬請期待"}</small>
      </div>
    );
  return <img className={className} src={src!} alt={alt} onError={() => setBroken(true)} />;
}

type Float = { id: CastId; delta: number; key: number };

/** 👑 莉莉絲 / 🐱 別西卜 / 😈 撒旦 chips with floating ±N and a detail popover. */
export function AffinityBar({ romance }: { romance: Romance }) {
  const [open, setOpen] = useState<CastId | null>(null);
  const [floats, setFloats] = useState<Float[]>([]);
  const prev = useRef(romance.affinity);
  useEffect(() => {
    const before = prev.current;
    prev.current = romance.affinity;
    const fresh = CAST_IDS.filter(id => before[id] !== romance.affinity[id]).map((id, i) => ({
      id,
      delta: romance.affinity[id] - before[id],
      key: Date.now() + i,
    }));
    if (!fresh.length) return;
    setFloats(list => [...list, ...fresh]);
    // Safety net per float (not cleared by the next change, so none get stuck).
    for (const f of fresh) timers.current.push(window.setTimeout(() => dropFloat(f.key), 1600));
  }, [romance.affinity]);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(t => window.clearTimeout(t)), []);
  const dropFloat = (key: number) => setFloats(list => list.filter(f => f.key !== key));
  const stage = open ? affinityStage(open, romance.affinity[open]) : null;
  return (
    <div className="affinity-bar" aria-label="三陣營好感度" data-testid="affinity-bar">
      {CAST_IDS.map(id => {
        const value = romance.affinity[id];
        const max = affinityStage(id, value).max;
        return (
          <button
            key={id}
            type="button"
            className={`affinity-chip is-${id} ${value > 0 ? "is-up" : value < 0 ? "is-down" : ""} ${max ? "is-max" : ""} ${open === id ? "is-open" : ""}`}
            onClick={() => setOpen(o => (o === id ? null : id))}
            aria-expanded={open === id}
            data-affinity={id}
            title={`${CAST[id].name} 好感 ${value > 0 ? "+" : ""}${value}`}
          >
            <span aria-hidden="true">{CAST[id].icon}</span>
            <b>{CAST[id].name}</b>
            <em data-testid={`affinity-${id}`}>{value > 0 ? `+${value}` : value}</em>
            {floats
              .filter(f => f.id === id)
              .map(f => (
                <i
                  key={f.key}
                  className={`affinity-float ${f.delta > 0 ? "up" : "down"}`}
                  aria-hidden="true"
                  onAnimationEnd={() => dropFloat(f.key)}
                >
                  {f.delta > 0 ? `+${f.delta}` : f.delta}
                </i>
              ))}
          </button>
        );
      })}
      {(romance.jealous || romance.heartMode) && (
        <span className={`romance-mode ${romance.heartMode ? "is-heart" : "is-rage"}`} data-testid="romance-mode">
          {romance.heartMode ? "💖 愛心閃光模式" : "🔥 魔物傷害 ×2"}
        </span>
      )}
      {open && stage && (
        <div className="affinity-pop" role="dialog" aria-label={`${stage.name} 好感度階段`}>
          <header>
            <span aria-hidden="true">{CAST[open].icon}</span>
            <div>
              <small>{CAST[open].role}</small>
              <b>
                {stage.name}：{romance.affinity[open] > 0 ? "+" : ""}
                {romance.affinity[open]} 【{stage.title}】
              </b>
            </div>
            <button type="button" className="icon-button" onClick={() => setOpen(null)} aria-label="關閉">
              ✕
            </button>
          </header>
          <ul>
            {stage.perks.map(p => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <small className="affinity-range">範圍 -5 ～ +5 · +4 以上為 MAX 階段</small>
        </div>
      )}
    </div>
  );
}

const POPUPS = {
  lilithMax: {
    className: "is-lilith",
    kicker: "TSUNDERE ALERT",
    title: "皇室的「一點點」心意",
    icon: "👑",
    speaker: "莉莉絲",
    line: "哼、哼！這才不是特地為你準備的！只是剛好多出來的加班津貼……還有一瓶小藥水而已！{hero}，你不准誤會！",
    note: "莉莉絲好感 MAX：之後每章開場「真的只有一些些些的無償幫忙」：+5 金與 10 HP 小藥水。",
    button: "（假裝沒看到她臉紅）收下",
  },
  jealousy: {
    className: "is-jealousy",
    kicker: "⚠️ RED ALERT ⚠️",
    title: "魔王的醋罈子打翻了！",
    icon: "🫙",
    speaker: "撒旦",
    line: "{hero}……你跟本王的別西卜，好像太、要、好、了？全軍聽令——狂暴模式，啟動！！",
    note: "後續所有魔物攻擊傷害 ×2！黑市必刷《愛妻解鎖 108 姿勢（？）全圖鑑》，【撒旦傳令官】出現率大幅提升。",
    button: "我、我去找阿財買書！",
  },
  heart: {
    className: "is-heart",
    kicker: "♡ LOVE FIREWORKS ♡",
    title: "撒旦好感暴升 MAX！",
    icon: "💖",
    speaker: "撒旦",
    line: "這本書……第 37 頁……別西卜一定會喜歡！{hero}，你是本王一輩子的戀愛軍師！！",
    note: "魔物傷害加倍解除！全魔物切換為【愛心閃光攻擊模式】：沒戴抗閃光墨鏡會被閃瞎受額外傷害，戴了則完全免疫。",
    button: "先戴好墨鏡再說",
  },
} as const;
export type RomancePopupKind = keyof typeof POPUPS;

/** Full-screen romance pop-up (tsundere / red alert / heart fireworks). */
export function RomancePopup({
  kind,
  heroName,
  onClose,
}: {
  kind: RomancePopupKind;
  heroName: string;
  onClose: () => void;
}) {
  const p = POPUPS[kind];
  return (
    <div className={`romance-popup ${p.className}`} role="dialog" aria-modal="true" aria-label={p.title} data-testid="romance-popup" data-kind={kind}>
      {kind === "heart" && (
        <span className="romance-fireworks" aria-hidden="true" style={{ backgroundImage: `url(${VFX_HEART_ATTACK})` }} />
      )}
      <article className="romance-card">
        <span className="romance-kicker">{p.kicker}</span>
        <span className="romance-icon" aria-hidden="true">{p.icon}</span>
        <h2>【{p.title}】</h2>
        <p className="romance-line">
          <b>{p.speaker}：</b>「{withHero(p.line, heroName)}」
        </p>
        <p className="romance-note">{p.note}</p>
        <button type="button" className="primary-button centered" onClick={onClose} data-testid="romance-close">
          {p.button}
        </button>
      </article>
    </div>
  );
}

const DIARIES = [
  {
    title: "早朝賴床",
    icon: "🛏️",
    text: "早朝鐘響了三次，別西卜把臉埋進撒旦的胸肌：「再五分鐘……」撒旦單手把整張床搬到議事廳，大臣們默默地在床邊開完會。",
  },
  {
    title: "溫泉雙人瑜珈",
    icon: "♨️",
    text: "撒旦照著《108 姿勢》第 12 頁示範「雙人樹式」，別西卜抱著貓咪頸枕在旁邊鼓掌。溫泉猴子們全程錄影，阿財把影片賣了三萬份。",
  },
  {
    title: "日記本與紙飛機",
    icon: "✈️",
    text: "別西卜把蜜月日記折成紙飛機射向王宮。莉莉絲接住，看完冷笑一聲蓋上「已閱」印章，順手把明信片貼滿了整面公文牆。",
  },
];

/** 📜 皇家設定集: two-tab modal (character files / honeymoon records). */
export function RoyalCodex({
  onClose,
  cgUnlocked,
}: {
  onClose: () => void;
  cgUnlocked: boolean;
}) {
  const [tab, setTab] = useState<"files" | "honeymoon">("files");
  return (
    <Modal
      title="📜 皇家設定集"
      kicker="ROYAL CODEX · 王室機密，閱後即焚"
      wide
      portal
      className="codex-modal"
      onClose={onClose}
    >
      <div className="codex" data-testid="royal-codex">
        <div className="codex-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "files"}
            className={tab === "files" ? "active" : ""}
            onClick={() => setTab("files")}
          >
            王室與魔界機密檔案
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "honeymoon"}
            className={tab === "honeymoon" ? "active" : ""}
            onClick={() => setTab("honeymoon")}
            data-testid="codex-tab-honeymoon"
          >
            {cgUnlocked ? "" : "🔒 "}蜜月與婚後甜寵實錄
          </button>
        </div>
        {tab === "files" ? (
          <section className="codex-page" role="tabpanel">
            <SafeImage className="codex-banner" src={CODEX_CHARACTERS} alt="莉莉絲、別西卜與撒旦的設定集橫幅" />
            <div className="codex-cards">
              {CAST_IDS.map(id => (
                <article key={id} className={`codex-card is-${id}`} data-codex-card={id}>
                  <span className="codex-stamp">TOP SECRET</span>
                  <h3>
                    {CAST[id].icon} {CAST[id].name}
                    <small>{CAST[id].en}</small>
                  </h3>
                  <em>{CAST[id].role}</em>
                  <p>{CAST[id].profile}</p>
                </article>
              ))}
            </div>
          </section>
        ) : (
          <section className="codex-page" role="tabpanel">
            {cgUnlocked ? (
              <>
                <SafeImage className="codex-banner" src={CODEX_HONEYMOON_CG} alt="婚後特典 CG：溫泉鄉的蜜月時光" />
                <div className="codex-cards">
                  {DIARIES.map(d => (
                    <article key={d.title} className="codex-card is-diary">
                      <h3>
                        {d.icon} {d.title}
                      </h3>
                      <p>{d.text}</p>
                    </article>
                  ))}
                </div>
              </>
            ) : (
              <div className="codex-sealed" data-testid="codex-sealed">
                <span aria-hidden="true">🔒</span>
                <b>婚後特典 CG 尚未解封</b>
                <p>通關任意結局，或解鎖任意 3 枚成就，即可解除封印。</p>
              </div>
            )}
          </section>
        )}
      </div>
    </Modal>
  );
}

/** Endings B / C / D (A plays the full comic). */
export function BranchEnding({
  ending,
  heroName,
  children,
}: {
  ending: EndingId;
  heroName: string;
  children: ReactNode;
}) {
  const info = ENDINGS[ending];
  return (
    <section className={`prologue-stage ending-stage branch-ending is-${ending}`} data-testid="ending" data-ending={ending}>
      <div className="branch-ending-grid">
        <article className="branch-ending-story">
          <span className="ending-ribbon">{info.ribbon}</span>
          <h1>
            結局 {ending}《{info.title}》
          </h1>
          {info.image ? (
            <SafeImage className="branch-ending-art" src={`${BASE}images/${info.image}`} alt={info.title} />
          ) : (
            <div className="branch-ending-art is-dark" aria-hidden="true">
              <span>📜</span>
            </div>
          )}
          {info.lines.map(line => (
            <p key={line}>{withHero(line, heroName)}</p>
          ))}
        </article>
        <div className="ending-card-wrap">{children}</div>
      </div>
    </section>
  );
}
