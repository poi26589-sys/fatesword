/**
 * 皇家冒險者勳章牆: probability jokes + comedy choices. Unlocks are kept in
 * localStorage forever (across runs); a failing storage just means nothing
 * persists.
 */
export const ACHIEVEMENTS_KEY = "fatesword.achievements";

export const ACHIEVEMENTS = Object.freeze(
  [
    {
      id: "naturalGod",
      icon: "🎲",
      title: "樣本空間的寵兒",
      formula: "P = 3/49 ≈ 6.12%",
      hint: "不靠作弊，天然擲出 11～12 點神技",
    },
    {
      id: "zeroMiracle",
      icon: "🥚",
      title: "零機率的奇蹟",
      formula: "P = 1/49",
      hint: "擲出 0 + 0 = 0 點",
    },
    {
      id: "conditional",
      icon: "🩸",
      title: "條件機率大師",
      formula: "P(A | B) = 1",
      hint: "單局使用 2 次以上黑市灌鉛魔骰",
    },
    {
      id: "mathWhiz",
      icon: "📐",
      title: "高中數學學霸",
      formula: "C(5,3) = 10",
      hint: "答對史萊姆的組合題，或抓出期望值老千",
    },
    {
      id: "loveAdvisor",
      icon: "💌",
      title: "皇家首席戀愛顧問",
      formula: "P(變心) = 0",
      hint: "在支線中幫國王與魔王助攻",
    },
    {
      id: "monsterSaviour",
      icon: "🕶️",
      title: "單身魔物救世主",
      formula: "閃光抗性 +100%",
      hint: "幫被閃瞎的魔物代購抗閃光墨鏡",
    },
    {
      id: "fusionMaster",
      icon: "✨",
      title: "跨職融合宗師",
      formula: "|融合技| ≥ 3",
      hint: "單局同時持有 3 招以上融合終極技",
    },
    {
      id: "mathTeacherCries",
      icon: "😭",
      title: "數學老師在哭泣",
      formula: "P(A) = 0，但你還是下注了",
      hint: "被骷髏老千騙走金幣",
    },
    {
      id: "chapterOne",
      icon: "🌲",
      title: "走出迷霧森林",
      formula: "12 / 12 步",
      hint: "擊敗第一章關底 Boss 空手道公雞宗師",
    },
    {
      id: "trueEnding",
      icon: "👑",
      title: "完美（？）結局",
      formula: "P(公主登基) = 1",
      hint: "打倒魔王城最後守衛，看完真結局",
    },
  ].map(a => Object.freeze(a))
);

export const ACHIEVEMENTS_BY_ID = Object.freeze(
  Object.fromEntries(ACHIEVEMENTS.map(a => [a.id, a]))
);

function storageOrNull(storage) {
  if (storage !== undefined) return storage;
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

/** Unlocked ids, in unlock order. */
export function readAchievements(storage) {
  const store = storageOrNull(storage);
  if (!store) return [];
  try {
    const list = JSON.parse(store.getItem(ACHIEVEMENTS_KEY) ?? "[]");
    return Array.isArray(list) ? list.filter(id => ACHIEVEMENTS_BY_ID[id]) : [];
  } catch {
    return [];
  }
}

/**
 * Unlock achievements. Returns only the ids that were new (to toast); known
 * or unknown ids are ignored.
 */
export function unlockAchievements(ids, storage) {
  const store = storageOrNull(storage);
  const have = readAchievements(store);
  const fresh = [...new Set(ids)].filter(
    id => ACHIEVEMENTS_BY_ID[id] && !have.includes(id)
  );
  if (fresh.length && store) {
    try {
      store.setItem(ACHIEVEMENTS_KEY, JSON.stringify([...have, ...fresh]));
    } catch {
      /* private mode: the toast still shows */
    }
  }
  return fresh;
}

/** Which dice achievements a natural (non-cheat) roll earns. */
export function rollAchievements(roll) {
  const dice = roll?.dice ?? [];
  const total = (Number(dice[0]) || 0) + (Number(dice[1]) || 0);
  const out = [];
  if (dice.length === 2 && total >= 11) out.push("naturalGod");
  if (dice.length === 2 && dice[0] === 0 && dice[1] === 0) out.push("zeroMiracle");
  return out;
}
