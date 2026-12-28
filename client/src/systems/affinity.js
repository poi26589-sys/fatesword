/**
 * v7 好感度：👑 莉莉絲 / 🐱 別西卜 / 😈 撒旦 / 🎲 機率女神（MAX = 12，初始 0）.
 *   負面 ≤ -3｜觀察中 -2～0｜友善 +1～+4｜親密 +5～+8｜心腹 +9～+11｜MAX +12
 *
 * Run state lives on `player.romance` (saved with the player):
 *   affinity: { lilith, beelzebub, satan, goddess }
 *   jealous     — 別西卜 reached MAX: 【魔王的醋罈子打翻了！】 monsters deal ×2
 *   heartMode   — 《愛妻解鎖 108 姿勢（？）全圖鑑》 delivered: ×2 lifted,
 *                 monsters switch to 愛心閃光攻擊 (blinding unless 抗閃光墨鏡)
 *   cheerleader — the goddess joined as a cheerleader (珍奶 or 好感 ≥ +6)
 *   bobaTreated — she was treated to 珍奶 this run (SQ-20): only then does a
 *                 雙六 earn her thank-you 小沙必利
 *   goddessAngry — her 「數學白教了」 penalty roll was already handed out
 *   monsters    — 👾 魔物好感度, one value per chapter { 1: 中式, 2: 西式,
 *                 3: 日式 }, -12..12; only the current chapter's counts
 *                 (MONSTER_RULES). Older saves (none, or one number) start at 0.
 *                 Kept out of `affinity` so no combat or ending rule reads it.
 *   bookDelivered, lilithMaxSeen, candyChapter, debtChapter, heraldSeen
 * Pure helpers only; Home.tsx and combatEngine.js call them.
 */
import { CAST, MONSTERS, monsterClan } from "../data/cast.js";
import { LILITH_ALLOWANCE, LILITH_MAX_GOLD, MONSTER_TIP_GOLD } from "../data/economy.js";

export const AFFINITY_MIN = -12;
export const AFFINITY_MAX = 12;
/** "刷滿 MAX" threshold for the stage perks. */
export const AFFINITY_MAX_STAGE = 12;
export const AFFINITY_NEGATIVE = -3;
export const AFFINITY_CLOSE = 5;
/** 女神啦啦隊入駐. */
export const CHEERLEADER_STAGE = 6;

export const ROMANCE_RULES = Object.freeze({
  lilithAllowance: LILITH_ALLOWANCE,
  lilithMaxGold: LILITH_MAX_GOLD,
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
    affinity: { lilith: 0, beelzebub: 0, satan: 0, goddess: 0 },
    monsters: { 1: 0, 2: 0, 3: 0 },
    cheerleader: false,
    bobaTreated: false,
    goddessAngry: false,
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
    monsters: { ...base.monsters, ...(r.monsters && typeof r.monsters === "object" ? r.monsters : {}) },
  };
}

/** 魔物好感度 of one chapter (0 for anything an older save held). */
export function monsterValue(romance, chapter = 1) {
  return clamp(romance?.monsters?.[chapter]);
}

const clamp = v => Math.max(AFFINITY_MIN, Math.min(AFFINITY_MAX, Math.round(Number(v) || 0)));

/**
 * Add affinity deltas ({ lilith: +2, beelzebub: -1 }). Never mutates.
 * `monsters` moves the 魔物好感度 of `chapter`.
 * Returns { player, changes: [{ id, from, to, delta }], triggers, achievements }.
 * triggers: "lilithMax" (first time 莉莉絲 MAX), "jealousy" (別西卜 MAX, the
 * 醋罈子 alarm), "cheerleader" (女神 ≥ +6), "goddessAngry" (女神 ≤ -3: the next
 * roll is forced low). "heart" never comes from here (see deliverBook).
 */
export function applyAffinity(player, deltas = {}, chapter = 1) {
  const romance = romanceOf(player);
  const affinity = { ...romance.affinity };
  const changes = [];
  let monsters = romance.monsters;
  for (const [id, raw] of Object.entries(deltas ?? {})) {
    if (id === MONSTERS.id && raw) {
      const from = monsterValue(romance, chapter);
      const to = clamp(from + raw);
      monsters = { ...monsters, [chapter]: to };
      if (to !== from) changes.push({ id, chapter, from, to, delta: to - from });
      continue;
    }
    if (!(id in affinity) || !raw) continue;
    const from = affinity[id];
    const to = clamp(from + raw);
    if (to === from) continue;
    affinity[id] = to;
    changes.push({ id, from, to, delta: to - from });
  }
  const next = { ...romance, affinity, monsters };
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
  if (affinity.goddess >= CHEERLEADER_STAGE && !romance.cheerleader) {
    next.cheerleader = true;
    triggers.push("cheerleader");
  }
  const out = { ...player, romance: next };
  if (affinity.goddess <= AFFINITY_NEGATIVE && !romance.goddessAngry) {
    next.goddessAngry = true;
    triggers.push("goddessAngry");
    out.fate = [...(player?.fate ?? []), "low"];
  } else if (affinity.goddess > AFFINITY_NEGATIVE) next.goddessAngry = false;
  return { player: out, changes, triggers, achievements };
}

/** Whether 《愛妻解鎖 108 姿勢（？）全圖鑑》 can be handed to 撒旦 now. */
export function canDeliverBook(player) {
  const r = romanceOf(player);
  return !r.bookDelivered && (Number(player?.items?.[BOOK_KEY]) || 0) > 0;
}

/**
 * Hand the book to 撒旦: 好感暴升 MAX, ×2 lifted, 愛心閃光攻擊模式 on.
 * v7: buying the book first is the only condition. Null without a book.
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

/**
 * 吃醋連鎖保底, asked again after every finished step of the last chapter:
 *   "herald"   — the 108 本 is in the bag but no ❓ is left ahead
 *   "merchant" — 撒旦 is jealous, no book yet and no 🛒 is left ahead
 *   "shades"   — 愛心閃光 has begun, 墨鏡 never bought and no 🛒 is left ahead
 *                (they only go on sale then, and 結局 B needs them)
 * Each comes once; the delivery returns if the book was too expensive then
 * (`rescueServed` / `shadesServed: "short"`) and the purse has caught up. Everything it needs
 * lives on `player.romance`, so a reload never loses it.
 */
export function jealousyRescue(player, { chapter, merchantAhead, eventAhead, gold = 0, bookPrice = 0, shadesPrice = 0 }) {
  if (chapter < 3 || !player) return null;
  const r = romanceOf(player);
  if (canDeliverBook(player)) return eventAhead || r.heraldStranded ? null : "herald";
  if (merchantAhead) return null;
  if (r.heartMode) {
    if (player.bought?.[SUNGLASSES_KEY] || Number(player.items?.[SUNGLASSES_KEY]) > 0) return null;
    if (!r.shadesServed) return "shades";
    return r.shadesServed === "short" && gold >= shadesPrice ? "shades" : null;
  }
  if (!r.jealous || r.bookDelivered) return null;
  if (!r.rescueServed) return "merchant";
  return r.rescueServed === "short" && gold >= bookPrice ? "merchant" : null;
}

/** Monster damage multiplier: ×2 while 撒旦 is jealous (until the book lands). */
export function enemyDamageMultiplier(romance) {
  return romance?.jealous && !romance?.heartMode ? ROMANCE_RULES.jealousMultiplier : 1;
}

/** Black-market surcharge: 莉莉絲 ≤ -3 puts you on the royal debt list. */
export function merchantSurcharge(romance) {
  return (romance?.affinity?.lilith ?? 0) <= AFFINITY_NEGATIVE ? ROMANCE_RULES.debtSurcharge : 0;
}

/** 皇家討債刺客: once per chapter while 莉莉絲 ≤ -3, the next fight is a debt collector. */
export function debtCollectorDue(romance, chapter) {
  return (romance?.affinity?.lilith ?? 0) <= AFFINITY_NEGATIVE && romance?.debtChapter !== chapter;
}

/**
 * Chapter-start perks from 莉莉絲. ≥ +1: 加班津貼 +5 金. MAX: plus 「真的只有
 * 一些些些的無償幫忙」 +3 金 and a 10 HP potion.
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

/** 別西卜 ≤ -3: a slipper flies in at the final fight (one die -1). */
export function slipperIncoming(romance) {
  return (romance?.affinity?.beelzebub ?? 0) <= AFFINITY_NEGATIVE;
}

/** 📣 女神啦啦隊: 好感 ≥ +6, or she was treated to bubble tea (SQ-20). */
export function cheerleaderReady(player) {
  const r = romanceOf(player);
  return r.cheerleader || r.affinity.goddess >= CHEERLEADER_STAGE;
}

const STAGES = {
  lilith: [
    [-12, "皇家黑名單", ["遭遇皇家討債刺客（每章 1 次）", "黑市全商品 +5 金"]],
    [-2, "可疑的約聘社畜", ["沒有加成：莉莉絲正在觀察你"]],
    [1, "王室特約社畜", ["進入新章節時發放加班津貼 +5 金"]],
    [5, "加班費有望人選", ["進入新章節 +5 金津貼", "莉莉絲開始記得你的名字"]],
    [9, "逼宮計畫核心成員", ["進入新章節 +5 金津貼", "決戰前可選擇「強硬討伐」"]],
    [12, "傲嬌女王的心腹・MAX", ["進入新章節 +5 金津貼", "再加 +3 金與 10 HP 小藥水（才不是特地的！）", "決戰前可選擇「強硬討伐」"]],
  ],
  beelzebub: [
    [-12, "枕頭大盜", ["最終戰被丟拖鞋：1 顆骰子 -1"]],
    [-2, "批公文的路人", ["沒有加成：別西卜在打瞌睡"]],
    [1, "摸魚夥伴", ["戰鬥 HP < 30% 時丟來草莓糖回 12 HP（每章 1 次）"]],
    [5, "蜜月知己", ["草莓糖照發", "⚠️ 再要好下去，撒旦就要注意到你了"]],
    [9, "差一點就太要好了", ["草莓糖照發", "⚠️ 撒旦的眼神越來越不對勁"]],
    [12, "國王的頭號閨蜜・MAX", ["草莓糖照發", "⚠️ 撒旦吃醋：魔物傷害 ×2！", "黑市必上架《愛妻解鎖 108 姿勢（？）全圖鑑》"]],
  ],
  satan: [
    [-12, "頭號情敵", ["撒旦看你的眼神有點危險"]],
    [-2, "閒雜人等", ["沒有加成"]],
    [1, "戀愛助攻手", ["最終戰首回合撒旦不放殺招"]],
    [5, "喜帖收件人", ["最終戰首回合撒旦不放殺招", "婚禮喜帖已經寫好你的名字"]],
    [9, "伴郎團首席", ["最終戰首回合撒旦不放殺招", "撒旦已經在幫你量伴郎西裝"]],
    [12, "戀愛軍師・MAX", ["最終戰首回合撒旦不放殺招", "你是他永遠的戀愛軍師"]],
  ],
  goddess: [
    [-12, "數學白教了", ["女神氣噗噗：下一次擲骰強制低點數"]],
    [-2, "樣本空間裡的路人", ["沒有加成：女神在打哈欠"]],
    [1, "聽得懂條件機率的勇者", ["計算／機率類檢定會收到女神的提示"]],
    [6, "女神啦啦隊入駐", ["每場戰鬥 1 次：擲出低點數時，隨機 1 顆骰子 +2"]],
    [12, "機率女神的得意門生・MAX", ["每場戰鬥 1 次：擲出低點數時，隨機 1 顆骰子 +2", "她把你的名字寫進期望值公式"]],
  ],
};

/**
 * 戰鬥嘴遁: dice total needed, the same in all three chapters. This chapter's
 * 魔物好感度 lowers it (MONSTER_RULES.talkSteps), never below `floor`.
 */
export const PERSUADE_TARGETS = Object.freeze({ mob: 8, elite: 9, boss: 10, floor: 8 });

/** 👾 魔物好感度 thresholds, read from the current chapter: 嘴遁 targets, friendlier or nastier lines, small tips. */
export const MONSTER_RULES = Object.freeze({
  /** [好感 at least, points off the 嘴遁 target], best first. */
  talkSteps: Object.freeze([Object.freeze([3, 2]), Object.freeze([1, 1])]),
  friendlyAt: 3,
  angryAt: -1,
  /** Added to every 嘴遁 target at `angryAt` or lower. */
  angryPoints: 1,
  tipChance: 0.3,
  tipGold: MONSTER_TIP_GOLD,
});

/** Points this chapter's 魔物好感度 takes off a 嘴遁 target: 2, 1, 0 or -1 (harder). */
export function monsterTalkBonus(player, chapter = 1) {
  const v = monsterValue(player?.romance, chapter);
  if (v <= MONSTER_RULES.angryAt) return -MONSTER_RULES.angryPoints;
  return MONSTER_RULES.talkSteps.find(([at]) => v >= at)?.[1] ?? 0;
}

/** 嘴遁 target of a rank ("mob" / "elite" / "boss"): { base, target }. */
export function talkTarget(rank, player, chapter = 1) {
  const base = PERSUADE_TARGETS[rank];
  return { base, target: Math.max(PERSUADE_TARGETS.floor, base - monsterTalkBonus(player, chapter)) };
}

/** Which taunts the monsters use: "friendly", "angry" or null (their usual ones). */
export function monsterMood(romance, chapter = 1) {
  const v = monsterValue(romance, chapter);
  if (v >= MONSTER_RULES.friendlyAt) return "friendly";
  return v <= MONSTER_RULES.angryAt ? "angry" : null;
}

/** Title and effects of a chapter's 魔物好感度 value; ✅ marks what is active now. */
export function monsterStage(value, chapter = 1) {
  const v = clamp(value);
  const { talkSteps, friendlyAt, angryAt, angryPoints, tipChance, tipGold } = MONSTER_RULES;
  const [[bestAt], [talkAt]] = talkSteps;
  const at = (rank, value) => talkTarget(rank, { romance: { monsters: { [chapter]: value } } }, chapter).target;
  const title = v <= -3 ? "魔物公敵" : v <= angryAt ? "有點顧人怨" : v < talkAt ? "路過的冒險者" : v < friendlyAt ? "魔物之友" : "魔物軍團榮譽團員";
  const mark = on => (on ? "✅" : "⬜");
  return {
    title,
    perks: [
      `${mark(v < talkAt && v > angryAt)} 嘴遁基本門檻：小怪 ≥ ${at("mob", 0)}、精英 ≥ ${at("elite", 0)}、Boss ≥ ${at("boss", 0)}`,
      `${mark(v >= talkAt && v < bestAt)} 好感 ≥ ${talkAt}：精英降到 ≥ ${at("elite", talkAt)}、Boss 降到 ≥ ${at("boss", talkAt)}`,
      `${mark(v >= bestAt)} 好感 ≥ ${bestAt}：精英與 Boss 都降到 ≥ ${at("boss", bestAt)}（最低門檻）`,
      `${mark(v >= friendlyAt)} 好感 ≥ ${friendlyAt}：魔物改說友善台詞，打贏時 ${Math.round(tipChance * 100)}% 機率多給 ${tipGold} 金小費`,
      `${mark(v <= angryAt)} 好感 ≤ ${angryAt}：魔物台詞變兇，嘴遁門檻全部 +${angryPoints}`,
      "只在本章有效：三章的魔物各記各的，換章會換成下一組",
      "嘴遁成功 +1（雙六 +2）；在本章奇遇幫助魔物也會提升，欺負或惡整魔物會下降",
    ],
    max: v >= AFFINITY_MAX_STAGE,
    name: `${monsterClan(chapter).name}好感度`,
  };
}

/** Stage title and perks for a faction value. */
export function affinityStage(id, value) {
  const list = STAGES[id] ?? STAGES.lilith;
  const v = clamp(value);
  let stage = list[0];
  for (const s of list) if (v >= s[0]) stage = s;
  return { title: stage[1], perks: stage[2], max: v >= AFFINITY_MAX_STAGE, name: CAST[id]?.name ?? id };
}
