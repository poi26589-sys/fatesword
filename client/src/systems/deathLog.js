/**
 * v7 全域死亡統計 + 死亡與輪迴／Boss 死法圖鑑. Kept in localStorage outside
 * every save, so 【重新開始】 and 【讀取存檔】 never wash it away.
 */
import { NEXT_RUN_BONUS } from "../data/economy.js";

export const TOTAL_DEATHS_KEY = "fatesword.total_deaths";
export const BOSS_DEATHS_KEY = "fatesword.boss_deaths";
export const RUN_BONUS_KEY = "fatesword.nextRunGold";
export const UNDYING_KEY = "fatesword.undyingBlessing";

/** 關底 Boss id → its 死法 medal and line. */
export const BOSS_DEATHS = Object.freeze({
  chickenboss: Object.freeze({ medal: "deathChicken", speaker: "空手道公雞宗師", line: "咕咕咕～連本宗師的手刀都接不住，回家多練十年吧！" }),
  foxboss: Object.freeze({ medal: "deathFox", speaker: "九尾狐娘", line: "哎呀，這位勇者這麼容易就暈倒了嗎？要幫你叫溫泉救護車嗎～" }),
  satanboss: Object.freeze({ medal: "deathSatan", speaker: "撒旦", line: "哼，竟然想打擾我跟別西卜的蜜月！給我回去重排隊！" }),
});

export const DEATH_MILESTONES = Object.freeze([
  Object.freeze({ at: 1, medal: "death1", speaker: "機率女神", line: "初次見面！別難過，下次記得讀檔或先存錢買藥喔～" }),
  Object.freeze({ at: 5, medal: "death5", speaker: "機率女神", line: "又見面了耶，集滿 5 點送你一句『建議先逛黑市』！" }),
  Object.freeze({ at: 12, medal: "death12", speaker: "機率女神", line: "12 次？！你連我的好感度上限（12）都要用死法湊滿嗎？" }),
  Object.freeze({ at: 30, medal: "death30", speaker: "莉莉絲／別西卜／撒旦", line: "我們連三場婚禮都辦完、睡衣都洗好了你還在死？！" }),
]);
export const FIRST_DEATH_GOLD = NEXT_RUN_BONUS.firstDeath;

function store(storage) {
  if (storage !== undefined) return storage;
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}
function read(key, fallback, storage) {
  try {
    const raw = store(storage)?.getItem(key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}
function write(key, value, storage) {
  try {
    store(storage)?.setItem(key, JSON.stringify(value));
  } catch {
    /* private mode */
  }
}

export function readDeaths(storage) {
  const bosses = read(BOSS_DEATHS_KEY, {}, storage);
  return {
    total: Math.max(0, Math.floor(Number(read(TOTAL_DEATHS_KEY, 0, storage)) || 0)),
    bosses: bosses && typeof bosses === "object" && !Array.isArray(bosses) ? bosses : {},
  };
}

/**
 * Count one death. `bossId` = the 關底 Boss that did it (or null).
 * Returns { total, bosses, medals, line: { speaker, line } | null }.
 */
export function recordDeath({ bossId = null } = {}, storage) {
  const before = readDeaths(storage);
  const total = before.total + 1;
  const bosses = { ...before.bosses };
  const medals = [];
  const boss = BOSS_DEATHS[bossId] ?? null;
  if (boss) {
    bosses[bossId] = (Number(bosses[bossId]) || 0) + 1;
    medals.push(boss.medal);
    write(BOSS_DEATHS_KEY, bosses, storage);
  }
  write(TOTAL_DEATHS_KEY, total, storage);
  const reached = DEATH_MILESTONES.filter(m => total >= m.at);
  medals.push(...reached.map(m => m.medal));
  if (Object.keys(BOSS_DEATHS).every(id => Number(bosses[id]) > 0)) medals.push("deathAll");
  if (total === 1) bankRunBonus(FIRST_DEATH_GOLD, storage);
  const exact = DEATH_MILESTONES.find(m => m.at === total);
  const line = exact ?? boss;
  return { total, bosses, medals, line: line ? { speaker: line.speaker, line: line.line } : null };
}

/** Gold waiting for the next run (安慰金 ACH-02 / ACH-37). */
export function bankRunBonus(gold, storage) {
  write(RUN_BONUS_KEY, (Number(read(RUN_BONUS_KEY, 0, storage)) || 0) + Math.max(0, Number(gold) || 0), storage);
}
export function takeRunBonus(storage) {
  const gold = Math.max(0, Number(read(RUN_BONUS_KEY, 0, storage)) || 0);
  if (gold) write(RUN_BONUS_KEY, 0, storage);
  return gold;
}

/** 不死小強祝福 can be switched off (on by default once earned). */
export function undyingEnabled(storage) {
  return read(UNDYING_KEY, true, storage) !== false;
}
export function setUndying(on, storage) {
  write(UNDYING_KEY, Boolean(on), storage);
}
