/**
 * v1.0 三陣營好感度：👑 莉莉絲 / 🐱 別西卜 / 😈 撒旦（-5 ～ +5，初始 0）.
 *
 * Run state lives on `player.romance` (saved with the player):
 *   affinity: { lilith, beelzebub, satan }
 *   jealous     — 別西卜 reached MAX: 【魔王的醋罈子打翻了！】 monsters deal ×2
 *   heartMode   — 《愛妻解鎖 108 姿勢（？）全圖鑑》 delivered: ×2 lifted,
 *                 monsters switch to 愛心閃光攻擊 (blinding unless 抗閃光墨鏡)
 *   bookDelivered, lilithMaxSeen, candyChapter, debtChapter, heraldSeen
 * Pure helpers only; Home.tsx and combatEngine.js call them.
 */
import { CAST } from "../data/cast.js";

export const AFFINITY_MIN = -5;
export const AFFINITY_MAX = 5;
/** "刷滿 MAX" threshold for the stage perks. */
export const AFFINITY_MAX_STAGE = 4;

export const ROMANCE_RULES = Object.freeze({
  lilithAllowance: 10,
  lilithMaxGold: 5,
  lilithMaxHeal: 10,
  debtSurcharge: 5,
  candyHeal: 12,
  candyThreshold: 0.3,
  jealousMultiplier: 2,
  heraldWeight: 0.8,
  heartBlindDamage: 4,
  slipperPenalty: 1,
});

export const BOOK_KEY = "loveBook";
export const SUNGLASSES_KEY = "sunglasses";

export function newRomance() {
  return {
    affinity: { lilith: 0, beelzebub: 0, satan: 0 },
    jealous: false,
    heartMode: false,
    bookDelivered: false,
    lilithMaxSeen: false,
    candyChapter: 0,
    debtChapter: 0,
    heraldSeen: false,
  };
}

/** A complete romance object, whatever an older save held. */
export function romanceOf(player) {
  const base = newRomance();
  const r = player?.romance ?? {};
  return {
    ...base,
    ...r,
    affinity: { ...base.affinity, ...(r.affinity ?? {}) },
  };
}

const clamp = v => Math.max(AFFINITY_MIN, Math.min(AFFINITY_MAX, Math.round(Number(v) || 0)));

/**
 * Add affinity deltas ({ lilith: +2, beelzebub: -1 }). Never mutates.
 * Returns { player, changes: [{ id, from, to, delta }], triggers, achievements }.
 * triggers: "lilithMax" (first time 莉莉絲 ≥ +4), "jealousy" (別西卜 ≥ +4,
 * the 醋罈子 alarm), "heart" never comes from here (see deliverBook).
 */
export function applyAffinity(player, deltas = {}) {
  const romance = romanceOf(player);
  const affinity = { ...romance.affinity };
  const changes = [];
  for (const [id, raw] of Object.entries(deltas ?? {})) {
    if (!(id in affinity) || !raw) continue;
    const from = affinity[id];
    const to = clamp(from + raw);
    if (to === from) continue;
    affinity[id] = to;
    changes.push({ id, from, to, delta: to - from });
  }
  const next = { ...romance, affinity };
  const triggers = [];
  const achievements = [];
  if (affinity.lilith >= AFFINITY_MAX_STAGE && !romance.lilithMaxSeen) {
    next.lilithMaxSeen = true;
    triggers.push("lilithMax");
    achievements.push("royalLittle");
  }
  if (affinity.beelzebub >= AFFINITY_MAX_STAGE && !romance.jealous && !romance.heartMode) {
    next.jealous = true;
    triggers.push("jealousy");
    achievements.push("jealousy");
  }
  if (Object.values(affinity).every(v => v >= 3)) achievements.push("lightbulb");
  return { player: { ...player, romance: next }, changes, triggers, achievements };
}

/** Whether 《愛妻解鎖 108 姿勢（？）全圖鑑》 can be handed to 撒旦 now. */
export function canDeliverBook(player) {
  const r = romanceOf(player);
  return r.jealous && !r.bookDelivered && (Number(player?.items?.[BOOK_KEY]) || 0) > 0;
}

/**
 * Hand the book to 撒旦: 好感暴升 MAX, ×2 lifted, 愛心閃光攻擊模式 on.
 * Returns null when there is no book (or nothing to fix).
 */
export function deliverBook(player) {
  if (!canDeliverBook(player)) return null;
  const romance = romanceOf(player);
  const items = { ...(player.items ?? {}) };
  delete items[BOOK_KEY];
  return {
    player: {
      ...player,
      items,
      romance: {
        ...romance,
        affinity: { ...romance.affinity, satan: AFFINITY_MAX },
        bookDelivered: true,
        heartMode: true,
        heraldSeen: true,
      },
    },
    achievements: ["bookSeller"],
  };
}

/** Monster damage multiplier: ×2 while 撒旦 is jealous (until the book lands). */
export function enemyDamageMultiplier(romance) {
  return romance?.jealous && !romance?.heartMode ? ROMANCE_RULES.jealousMultiplier : 1;
}

/** Black-market surcharge: 莉莉絲 ≤ -2 puts you on the royal debt list. */
export function merchantSurcharge(romance) {
  return (romance?.affinity?.lilith ?? 0) <= -2 ? ROMANCE_RULES.debtSurcharge : 0;
}

/** 皇家討債刺客: once per chapter while 莉莉絲 ≤ -2, the next fight is a debt collector. */
export function debtCollectorDue(romance, chapter) {
  return (romance?.affinity?.lilith ?? 0) <= -2 && romance?.debtChapter !== chapter;
}

/**
 * Chapter-start perks from 莉莉絲. ≥ +1: 加班津貼 +10 金. MAX: plus 「真的只有
 * 一些些些的無償幫忙」 +5 金 and a 10 HP potion.
 */
export function chapterStartPerks(romance) {
  const lilith = romance?.affinity?.lilith ?? 0;
  const out = { gold: 0, heal: 0, notes: [] };
  if (lilith >= 1) {
    out.gold += ROMANCE_RULES.lilithAllowance;
    out.notes.push(`👑 莉莉絲發放加班津貼 +${ROMANCE_RULES.lilithAllowance} 金`);
  }
  if (lilith >= AFFINITY_MAX_STAGE) {
    out.gold += ROMANCE_RULES.lilithMaxGold;
    out.heal += ROMANCE_RULES.lilithMaxHeal;
    out.notes.push(`「才、才不是特地幫你的！」+${ROMANCE_RULES.lilithMaxGold} 金與 ${ROMANCE_RULES.lilithMaxHeal} HP 小藥水`);
  }
  return out;
}

/** 別西卜 ≥ +1: 皇家草莓糖 (once per chapter) when HP < 30%. */
export function candyReady(romance, chapter) {
  return (romance?.affinity?.beelzebub ?? 0) >= 1 && romance?.candyChapter !== chapter;
}

/** 撒旦 ≥ +1: the final boss holds back its killer move on turn 1. */
export function satanHoldsBack(romance) {
  return (romance?.affinity?.satan ?? 0) >= 1;
}

/** 別西卜 ≤ -2: a slipper flies in at the final fight (one die -1). */
export function slipperIncoming(romance) {
  return (romance?.affinity?.beelzebub ?? 0) <= -2;
}

const STAGES = {
  lilith: [
    [-5, "皇家黑名單", ["遭遇皇家討債刺客（每章 1 次）", "黑市全商品 +5 金"]],
    [-1, "可疑的約聘社畜", ["沒有加成：莉莉絲正在觀察你"]],
    [1, "王室特約社畜", ["換章時發放加班津貼 +10 金"]],
    [4, "傲嬌女王的心腹・MAX", ["換章 +10 金津貼", "每章開場 +5 金與 10 HP 小藥水（才不是特地的！）"]],
  ],
  beelzebub: [
    [-5, "拖鞋警戒對象", ["最終戰被丟拖鞋：1 顆骰子 -1"]],
    [-1, "批公文的路人", ["沒有加成：別西卜在打瞌睡"]],
    [1, "草莓糖投餵對象", ["戰鬥 HP < 30% 時回 12 HP（每章 1 次）"]],
    [4, "國王的頭號閨蜜・MAX", ["草莓糖照發", "⚠️ 撒旦吃醋：魔物傷害 ×2！", "黑市必刷《愛妻解鎖 108 姿勢（？）全圖鑑》"]],
  ],
  satan: [
    [-5, "頭號情敵", ["撒旦看你的眼神有點危險"]],
    [-1, "閒雜人等", ["沒有加成"]],
    [1, "收斂殺氣中", ["最終戰首回合撒旦不放殺招"]],
    [5, "戀愛軍師・MAX", ["首回合不放殺招", "魔物改用愛心閃光攻擊（戴墨鏡完全免疫）"]],
  ],
};

/** Stage title and perks for a faction value. */
export function affinityStage(id, value) {
  const list = STAGES[id] ?? STAGES.lilith;
  const v = clamp(value);
  let stage = list[0];
  for (const s of list) if (v >= s[0]) stage = s;
  return { title: stage[1], perks: stage[2], max: v >= AFFINITY_MAX_STAGE, name: CAST[id]?.name ?? id };
}
