/**
 * v1.0 royal UI: the top-bar 好感度 panel, the romance pop-ups, the
 * 📜 皇家設定集 codex, branch endings and a fail-safe <img>.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CAST, CAST_IDS, MONSTERS, monsterClan, withHero, type CastId } from "../../data/cast.js";
import { affinityStage, monsterStage, monsterValue, type Romance } from "../../systems/affinity.js";
import { ENDINGS, endingLines, type EndingId } from "../../systems/endings.js";
import { CODEX_CHARACTERS, CODEX_HONEYMOON_CG, VFX_HEART_ATTACK, endingCg } from "./assets";
import { Modal } from "./GameUI";
import "./royal.css";
import "./v7.css";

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

type ChipId = CastId | "monsters";
/** Top-bar order: the four cast members, then 👾 魔物軍團. */
const CHIP_IDS: readonly ChipId[] = [...CAST_IDS, MONSTERS.id];
const chipInfo = (id: ChipId, chapter: number) => (id === "monsters" ? { ...MONSTERS, ...monsterClan(chapter) } : CAST[id]);
const chipStage = (id: ChipId, value: number, chapter: number) =>
  id === "monsters" ? monsterStage(value, chapter) : affinityStage(id, value);

type Float = { id: ChipId; delta: number; key: number };

/** 👑 莉莉絲 / 🐱 別西卜 / 😈 撒旦 / 🎲 機率女神 / 👾 魔物 chips with floating ±N and a
 *  detail popover. 魔物 always shows the current chapter's own value (中式／西式／日式). */
export function AffinityBar({ romance, chapter }: { romance: Romance; chapter: number }) {
  const [open, setOpen] = useState<ChipId | null>(null);
  const [floats, setFloats] = useState<Float[]>([]);
  const values = useMemo<Record<ChipId, number>>(
    () => ({ ...romance.affinity, monsters: monsterValue(romance, chapter) }),
    [romance, chapter]
  );
  const prev = useRef({ values, chapter });
  useEffect(() => {
    const { values: before, chapter: from } = prev.current;
    prev.current = { values, chapter };
    // A new chapter swaps in another 魔物 value: that is not a gain or a loss.
    const fresh = CHIP_IDS.filter(id => before[id] !== values[id] && !(id === "monsters" && from !== chapter)).map((id, i) => ({
      id,
      delta: values[id] - before[id],
      key: Date.now() + i,
    }));
    if (!fresh.length) return;
    setFloats(list => [...list, ...fresh]);
    // Safety net per float (not cleared by the next change, so none get stuck).
    for (const f of fresh) timers.current.push(window.setTimeout(() => dropFloat(f.key), 1600));
  }, [values, chapter]);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(t => window.clearTimeout(t)), []);
  const dropFloat = (key: number) => setFloats(list => list.filter(f => f.key !== key));
  const stage = open ? chipStage(open, values[open], chapter) : null;
  return (
    <div className="affinity-bar" aria-label="好感度：莉莉絲、別西卜、撒旦、機率女神、魔物" data-testid="affinity-bar">
      {CHIP_IDS.map(id => {
        const value = values[id];
        const max = chipStage(id, value, chapter).max;
        return (
          <button
            key={id}
            type="button"
            className={`affinity-chip is-${id} ${value > 0 ? "is-up" : value < 0 ? "is-down" : ""} ${max ? "is-max" : ""} ${open === id ? "is-open" : ""}`}
            onClick={() => setOpen(o => (o === id ? null : id))}
            aria-expanded={open === id}
            data-affinity={id}
            title={`${chipInfo(id, chapter).name}好感度 ${value > 0 ? "+" : ""}${value}`}
          >
            <span aria-hidden="true">{chipInfo(id, chapter).icon}</span>
            <b>{chipInfo(id, chapter).name}</b>
            {id === "monsters" && <small className="affinity-clan">{monsterClan(chapter).short}</small>}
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
      {open && stage && (
        <div className="affinity-pop" role="dialog" aria-label={`${chipInfo(open, chapter).name}好感度階段`}>
          <header>
            <span aria-hidden="true">{chipInfo(open, chapter).icon}</span>
            <div>
              <small>{chipInfo(open, chapter).role}</small>
              <b>
                {stage.name}：{values[open] > 0 ? "+" : ""}
                {values[open]} 【{stage.title}】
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
          <small className="affinity-range">範圍 -12 ～ +12 · +12 為 MAX</small>
        </div>
      )}
    </div>
  );
}

/** 🔥 魔物傷害 ×2 ／ 💖 愛心閃光: sits beside the bag badges, off the chip line. */
export function RomanceModeTag({ romance }: { romance: Romance }) {
  if (!romance.jealous && !romance.heartMode) return null;
  return (
    <span className={`romance-mode ${romance.heartMode ? "is-heart" : "is-rage"}`} data-testid="romance-mode"
      title={romance.heartMode ? "愛心閃光模式：沒戴墨鏡每次多受 4 點傷害" : "撒旦吃醋中：魔物傷害 ×2"}>
      {romance.heartMode ? (
        <>💖 <span className="romance-mode-long">愛心</span>閃光<span className="romance-mode-long">模式</span></>
      ) : (
        <>🔥 <span className="romance-mode-long">魔物</span>傷害 ×2</>
      )}
    </span>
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
    note: "莉莉絲好感 MAX：之後每章開場「真的只有一些些些的無償幫忙」：+3 金與 10 HP 小藥水。",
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
    button: "我、我去黑市找書！",
  },
  heart: {
    className: "is-heart",
    kicker: "♡ LOVE FIREWORKS ♡",
    title: "撒旦好感暴升 MAX！",
    icon: "💖",
    speaker: "撒旦",
    line: "這本書……第 37 頁……別西卜一定會喜歡！{hero}，你是本王一輩子的戀愛軍師！！",
    note: "魔物傷害加倍解除！全魔物切換為【愛心閃光攻擊模式】：沒戴抗閃光墨鏡會被閃瞎受額外傷害，戴了則完全免疫。",
    button: "不客氣，祝你們幸福",
  },
  cheerleader: {
    className: "is-heart",
    kicker: "📣 CHEER SQUAD 📣",
    title: "機率女神啦啦隊入駐！",
    icon: "🎲",
    speaker: "機率女神",
    line: "加油加油！看在{hero}這麼會算數學的份上，本女神幫你把骰子偷撥一格！",
    note: "每場戰鬥 1 次：擲出低點數時，自動把 1 顆骰子 +2。別西卜好感夠高時，會一起組成雙人啦啦隊。",
    button: "（接過金色彩球）",
  },
  goddessAngry: {
    className: "is-jealousy",
    kicker: "⚠️ MATH ERROR ⚠️",
    title: "數學白教了",
    icon: "💢",
    speaker: "機率女神",
    line: "我的期望值白教你了！{hero}，下一把等著看吧！",
    note: "下一次擲骰會被女神動手腳：強制低點數。",
    button: "我回去重修機率……",
  },
} as const;
export type RomancePopupKind = keyof typeof POPUPS;

/** Full-screen romance pop-up (tsundere / red alert / heart fireworks). */
export function RomancePopup({
  kind,
  heroName,
  wasJealous = false,
  shaded = false,
  onClose,
}: {
  kind: RomancePopupKind;
  /** "heart" only: 撒旦 was jealous, so the ×2 really is lifted now. */
  wasJealous?: boolean;
  /** "heart" only: 抗閃光墨鏡 already in the bag. */
  shaded?: boolean;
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
        <p className="romance-note">
          {kind === "heart"
            ? `${wasJealous ? "魔物傷害 ×2 解除！" : ""}之後全魔物切換為【愛心閃光攻擊模式】：${shaded ? "你有抗閃光墨鏡，完全免疫。" : "沒戴抗閃光墨鏡，每次被打多扣 4 HP；戴了就完全免疫。"}`
            : p.note}
        </p>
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
    text: "撒旦照著《108 姿勢》第 12 頁示範「雙人樹式」，別西卜抱著貓咪頸枕在旁邊鼓掌。溫泉猴子們全程錄影，黑市商人把影片賣了三萬份。",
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
  endingsSeen = [],
  sketches = false,
}: {
  onClose: () => void;
  cgUnlocked: boolean;
  /** Endings already reached: only these CGs are listed. */
  endingsSeen?: readonly string[];
  /** 全職業制霸: the line-art view of the character banner. */
  sketches?: boolean;
}) {
  const [tab, setTab] = useState<"files" | "honeymoon" | "endings">("files");
  const [lineArt, setLineArt] = useState(false);
  const seen = Object.values(ENDINGS).filter(e => endingsSeen.includes(e.id));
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
          <button
            type="button"
            role="tab"
            aria-selected={tab === "endings"}
            className={tab === "endings" ? "active" : ""}
            onClick={() => setTab("endings")}
            data-testid="codex-tab-endings"
          >
            結局 CG 收藏
          </button>
        </div>
        {tab === "endings" ? (
          <section className="codex-page" role="tabpanel" data-testid="codex-endings">
            {seen.length ? (
              <div className="codex-cg-grid">
                {seen.map(e => (
                  <figure key={e.id} data-cg={e.id}>
                    <SafeImage src={endingCg(e.image!)} alt={e.title} />
                    <figcaption>{e.title}</figcaption>
                  </figure>
                ))}
              </div>
            ) : (
              <div className="codex-sealed">
                <span aria-hidden="true">🖼️</span>
                <b>還沒有收藏任何結局</b>
                <p>通關後，看過的結局 CG 會留在這裡。</p>
              </div>
            )}
          </section>
        ) : tab === "files" ? (
          <section className="codex-page" role="tabpanel">
            {sketches && (
              <button type="button" className="secondary-button compact" onClick={() => setLineArt(v => !v)}>
                {lineArt ? "🎨 回到彩稿" : "✏️ 看線稿彩蛋"}
              </button>
            )}
            <SafeImage className={`codex-banner ${lineArt ? "is-lineart" : ""}`} src={CODEX_CHARACTERS} alt="莉莉絲、別西卜與撒旦的設定集橫幅" />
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

/** Every ending but A (which plays the comic first): CG + story + result card. */
export function BranchEnding({
  ending,
  heroName,
  player,
  children,
}: {
  ending: EndingId;
  heroName: string;
  player?: any;
  children: ReactNode;
}) {
  const info = ENDINGS[ending];
  return (
    <section className={`prologue-stage ending-stage branch-ending is-${ending}`} data-testid="ending" data-ending={ending}>
      <div className="branch-ending-grid">
        <article className="branch-ending-story">
          <span className="ending-ribbon">{info.ribbon}</span>
          <h1>《{info.title}》</h1>
          <SafeImage className="branch-ending-art" src={info.image ? endingCg(info.image) : null} alt={info.title} />
          {endingLines(ending, player).map(line => (
            <p key={line}>{withHero(line, heroName)}</p>
          ))}
        </article>
        <div className="ending-card-wrap">{children}</div>
      </div>
    </section>
  );
}
