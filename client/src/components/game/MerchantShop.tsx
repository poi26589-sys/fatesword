import { Coins, RefreshCw } from "lucide-react";
import {
  MERCHANT,
  MERCHANT_ITEMS_BY_ID,
  MERCHANT_RULES,
} from "../../data/merchantItems.js";
import { SKILLS } from "../../data/skills.js";
import { CHAIN_ITEMS, canBuy, canRefresh, hasFreshGoods, itemCount, priceFor, sellOffers, specialsOpen, type Shop } from "../../systems/blackMarket.js";
import { SkillCard } from "./GameUI";
import "./merchant.css";
import "./v7.css";
import { useState } from "react";
import { MERCHANT_PORTRAIT } from "./assets";

/** 阿財's portrait; falls back to the hand-drawn SVG goblin if it fails. */
export function GoblinArt() {
  const [broken, setBroken] = useState(false);
  if (!broken)
    return (
      <img
        className="goblin-art goblin-portrait"
        src={MERCHANT_PORTRAIT}
        alt="黑市商人・阿財"
        onError={() => setBroken(true)}
      />
    );
  return (
    <svg className="goblin-art" viewBox="0 0 120 120" aria-hidden="true">
      {/* backpack */}
      <rect x="44" y="18" width="70" height="86" rx="12" fill="#8a5a2b" stroke="#1a1a1a" strokeWidth="3" />
      <rect x="50" y="10" width="58" height="22" rx="8" fill="#a8743c" stroke="#1a1a1a" strokeWidth="3" />
      {/* flyers sticking out */}
      <g className="goblin-flyers">
        <rect x="56" y="-2" width="20" height="26" fill="#fff" stroke="#1a1a1a" strokeWidth="2" transform="rotate(-14 66 11)" />
        <text x="60" y="15" fontSize="11" transform="rotate(-14 66 11)">✈</text>
        <rect x="84" y="-1" width="20" height="26" fill="#ffe36b" stroke="#1a1a1a" strokeWidth="2" transform="rotate(12 94 12)" />
        <text x="87" y="16" fontSize="8" fontWeight="900" transform="rotate(12 94 12)">1+1</text>
      </g>
      {/* dice */}
      <g className="goblin-dice">
        <rect x="88" y="40" width="20" height="20" rx="4" fill="#fff" stroke="#1a1a1a" strokeWidth="2.5" />
        <circle cx="93" cy="45" r="2" /><circle cx="98" cy="50" r="2" /><circle cx="103" cy="55" r="2" />
        <rect x="92" y="66" width="18" height="18" rx="4" fill="#fff" stroke="#1a1a1a" strokeWidth="2.5" transform="rotate(14 101 75)" />
        <circle cx="97" cy="71" r="1.8" /><circle cx="105" cy="71" r="1.8" /><circle cx="97" cy="79" r="1.8" /><circle cx="105" cy="79" r="1.8" />
      </g>
      {/* ears */}
      <path d="M14 46 L-2 34 L18 58 Z" fill="#6cbf4a" stroke="#1a1a1a" strokeWidth="3" strokeLinejoin="round" />
      <path d="M80 46 L96 34 L76 58 Z" fill="#6cbf4a" stroke="#1a1a1a" strokeWidth="3" strokeLinejoin="round" />
      {/* head */}
      <ellipse cx="47" cy="56" rx="34" ry="30" fill="#7fd35a" stroke="#1a1a1a" strokeWidth="3" />
      {/* sunglasses */}
      <path d="M18 48 H76" stroke="#1a1a1a" strokeWidth="4" />
      <rect x="20" y="45" width="24" height="14" rx="5" fill="#111" />
      <rect x="50" y="45" width="24" height="14" rx="5" fill="#111" />
      <path d="M24 48 L32 48" stroke="#9ff" strokeWidth="2" strokeLinecap="round" />
      <path d="M54 48 L62 48" stroke="#9ff" strokeWidth="2" strokeLinecap="round" />
      {/* grin with a gold tooth */}
      <path d="M30 70 Q47 84 66 68" fill="#fff" stroke="#1a1a1a" strokeWidth="3" />
      <rect x="45" y="72" width="6" height="6" fill="#ffd84a" stroke="#1a1a1a" strokeWidth="1.5" />
      {/* body */}
      <path d="M22 84 Q47 76 72 84 L78 118 H16 Z" fill="#3b3b52" stroke="#1a1a1a" strokeWidth="3" />
      <path d="M40 84 L47 100 L54 84" fill="none" stroke="#ffd84a" strokeWidth="3" />
    </svg>
  );
}

/** Roadside prompt after a battle: 「路邊巧遇旅行商人！」 */
export function MerchantPrompt({ onVisit, onSkip }: { onVisit: () => void; onSkip: () => void }) {
  return (
    <div className="merchant-prompt" data-merchant-prompt>
      <GoblinArt />
      <div className="merchant-bubble">
        <strong>{MERCHANT.meetLine}</strong>
        <p>{MERCHANT.line}</p>
        <small>錯過就沒有了：離開後商人會消失在路邊。</small>
      </div>
      <div className="merchant-prompt-actions">
        <button className="merchant-btn primary" onClick={onVisit}>
          逛逛黑市
        </button>
        <button className="merchant-btn" onClick={onSkip}>
          直接趕路
        </button>
      </div>
    </div>
  );
}

export default function MerchantShop({
  shop,
  gold,
  player,
  note,
  picking,
  pendingSkill,
  onBuy,
  onRefresh,
  onLeave,
  onPickSkill,
  onCancelPick,
  onReplace,
  onDiscard,
  onSell,
}: {
  shop: Shop;
  gold: number;
  player: any;
  /** Last purchase result (gossip, blind-box result, ...). */
  note: string;
  /** Choosing a skill for the copy scroll. */
  picking: boolean;
  /** Blind-box skill waiting for a slot (bar full). */
  pendingSkill: any;
  /** `mode` = who gets the 遮瑕膏. */
  onBuy: (id: string, mode?: "self" | "gift") => void;
  onRefresh: () => void;
  onLeave: () => void;
  onPickSkill: (index: number) => void;
  onCancelPick: () => void;
  onReplace: (index: number) => void;
  onDiscard: () => void;
  onSell: (offerId: string) => void;
}) {
  const busy = picking || !!pendingSkill;
  const restockable = hasFreshGoods(shop, player?.items ?? {}, player?.bought);
  return (
    <div className="merchant-shop" data-merchant-shop>
      <header className="merchant-head">
        <GoblinArt />
        <div className="merchant-bubble">
          <p>{note || MERCHANT.line}</p>
        </div>
        <span className="merchant-gold" title="持有金幣">
          <Coins size={15} /> {gold}
        </span>
      </header>

      {picking ? (
        <section className="merchant-pick">
          <p className="merchant-pick-title">
            📜 技能複製卷軸：選一招要立刻疊加的技能（Lv+1，累加基礎數值）
          </p>
          <div className="merchant-skill-grid">
            {player.skills.map((s: any, i: number) => (
              <SkillCard
                key={s.id}
                skill={s}
                compact
                player={player}
                planning
                actionLabel="複製疊加"
                onClick={() => onPickSkill(i)}
              />
            ))}
          </div>
          <button className="merchant-btn" onClick={onCancelPick}>
            先不買了
          </button>
        </section>
      ) : pendingSkill ? (
        <section className="merchant-pick">
          <p className="merchant-pick-title">
            🎁 盲盒開出【{SKILLS[pendingSkill.id]?.name}】，但技能欄已滿：選一格替換，或放棄它。
          </p>
          <div className="merchant-skill-grid">
            {player.skills.map((s: any, i: number) => (
              <SkillCard
                key={s.id}
                skill={s}
                compact
                player={player}
                planning
                actionLabel="替換"
                onClick={() => onReplace(i)}
              />
            ))}
          </div>
          <button className="merchant-btn" onClick={onDiscard}>
            放棄這張
          </button>
        </section>
      ) : !shop.shelf.length ? (
        shop.emergency ? null : <p className="merchant-empty">🧺 貨架空空如也。阿財：「這輪的貨都被你掃光啦，大戶！」</p>
      ) : (
        <section className="merchant-shelf" aria-label="黑市貨架">
          {shop.shelf.map(id => {
            const item = MERCHANT_ITEMS_BY_ID[id];
            const items = player?.items ?? {};
            const relic = item.kind === "relic";
            const owned = relic && itemCount(items, item.stashKey ?? "") > 0;
            const sold = owned || shop.sold.includes(id);
            const affordable = canBuy(shop, id, gold, items);
            const price = priceFor(id, items, shop.surcharge);
            return (
              <article
                key={id}
                className={`merchant-item ${relic ? "is-relic" : ""} ${sold ? "is-sold" : ""} ${!sold && !affordable ? "is-poor" : ""}`}
                data-item={id}
              >
                <span className="merchant-item-icon" aria-hidden="true">
                  {item.icon}
                </span>
                <h3>【{item.name}】</h3>
                <p>{item.effect}</p>
                <span className="merchant-item-kind">
                  {relic ? "✨ 永久被動遺物" : item.kind === "premium" ? "💎 高級補給" : item.kind === "crystal" ? "🔮 永久 +1 存檔格" : item.kind === "stash" ? "收進背包" : "立即生效"}
                </span>
                {item.rare && <span className="merchant-item-limit">⭐ 本輪限購 1 次</span>}
                <button
                  className="merchant-buy"
                  disabled={sold || !affordable || busy}
                  onClick={() => onBuy(id)}
                >
                  {sold ? (owned ? "已擁有" : "已售出") : affordable ? `購買 ${price} 金` : `金幣不足（${price}）`}
                </button>
              </article>
            );
          })}
        </section>
      )}

      {!busy && shop.gifts?.length ? (
        <section className="merchant-gifts" aria-label="皇家好感度禮物專區" data-testid="gift-shelf">
          <h3 className="merchant-gifts-title">
            👑 皇家好感度禮物專區
            {shop.surcharge ? <small>（皇家黑名單加價 +{shop.surcharge} 金）</small> : null}
          </h3>
          <div className="merchant-gift-grid is-three">
            {shop.gifts.map(id => {
              const item = MERCHANT_ITEMS_BY_ID[id];
              const items = player?.items ?? {};
              const sold = shop.sold.includes(id);
              const affordable = canBuy(shop, id, gold, items);
              const price = priceFor(id, items, shop.surcharge);
              return (
                <article
                  key={id}
                  className={`merchant-gift ${sold ? "is-sold" : ""}`}
                  data-item={id}
                >
                  <span className="merchant-item-icon" aria-hidden="true">
                    {item.icon}
                  </span>
                  <div>
                    <b>【{item.name}】</b>
                    <p>{item.effect}</p>
                  </div>
                  <button
                    className="merchant-buy"
                    disabled={sold || !affordable}
                    onClick={() => onBuy(id)}
                  >
                    {sold ? "已送出" : affordable ? `${price} 金` : `不足 ${price}`}
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      ) : null}

      {!busy && shop.specials && specialsOpen(shop) ? (
        <section className="merchant-gifts merchant-specials" aria-label="雙刃劍專區" data-testid="special-shelf">
          <h3 className="merchant-gifts-title">
            ⚔️ 雙刃劍專區<small>（好用，但會得罪人）</small>
          </h3>
          <div className="merchant-gift-grid">
            {shop.specials.map(id => {
              const item = MERCHANT_ITEMS_BY_ID[id];
              const items = player?.items ?? {};
              const sold = shop.sold.includes(id);
              const affordable = canBuy(shop, id, gold, items);
              const price = priceFor(id, items, shop.surcharge);
              const label = sold ? "已售出" : affordable ? `${price} 金` : gold < price ? `不足 ${price}` : "二選一";
              return (
                <article key={id} className={`merchant-gift is-special ${CHAIN_ITEMS.includes(id) ? "is-chain" : ""} ${sold ? "is-sold" : ""}`} data-item={id}>
                  <span className="merchant-item-icon" aria-hidden="true">{item.icon}</span>
                  <div>
                    <b>{item.name.startsWith("《") ? item.name : `【${item.name}】`}</b>
                    <p>{item.effect}</p>
                  </div>
                  {item.kind === "concealer" && affordable ? (
                    <span className="merchant-buy-pair">
                      <button className="merchant-buy" onClick={() => onBuy(id, "self")}>自己用 {price}</button>
                      <button className="merchant-buy" onClick={() => onBuy(id, "gift")}>送莉莉絲 {price}</button>
                    </span>
                  ) : (
                    <button className="merchant-buy" disabled={sold || !affordable} onClick={() => onBuy(id)}>
                      {label}
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      ) : null}

      {!busy && !shop.emergency && sellOffers(player?.items ?? {}).length ? (
        <section className="merchant-gifts" aria-label="賣東西給阿財" data-testid="sell-shelf">
          <h3 className="merchant-gifts-title">💱 賣東西給阿財</h3>
          <div className="merchant-gift-grid">
            {sellOffers(player?.items ?? {}).map(offer => (
              <article key={offer.id} className="merchant-gift" data-sell={offer.id}>
                <span className="merchant-item-icon" aria-hidden="true">{offer.icon}</span>
                <div>
                  <b>{offer.label}</b>
                  <p>{offer.effect}</p>
                </div>
                <button className="merchant-buy" onClick={() => onSell(offer.id)}>+{offer.gold} 金</button>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      <footer className="merchant-foot">
        <button
          className="merchant-btn"
          disabled={busy || !canRefresh(shop, gold, player?.items ?? {}, player?.bought)}
          onClick={onRefresh}
        >
          <RefreshCw size={14} />{" "}
          {shop.refreshesLeft > 0 && !restockable ? "沒有新貨可刷了" : `刷新貨架（${MERCHANT_RULES.refreshCost} 金 · 剩 ${shop.refreshesLeft} 次）`}
        </button>
        <button className="merchant-btn primary" disabled={busy} onClick={onLeave}>
          離開黑市
        </button>
      </footer>
    </div>
  );
}
