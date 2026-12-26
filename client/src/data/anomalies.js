export const ANOMALY_RULES = Object.freeze({
  stunChance: 0.5,
  copyChance: 0.5,
  maxHpHeal: 0.15,
  cooldownResetChance: 0.3,
});

export const ANOMALIES = Object.freeze({
  egg: Object.freeze({
    id: "egg",
    name: "雙蛋黃大失敗",
    description: `技能變成丟生雞蛋：打空 0 傷害＋印堂發黑（黑雲下雨），${ANOMALY_RULES.stunChance * 100}% 機率讓敵人腳滑暈眩 1 回合。`,
  }),
  doublecast: Object.freeze({
    id: "doublecast",
    name: "雙倍施法",
    description: `每次自動連發 2 次；下回合敵人有 ${ANOMALY_RULES.copyChance * 100}% 機率偷學原招，反放一次。`,
  }),
  divine: Object.freeze({
    id: "divine",
    name: "神明偏愛",
    description: `雙六神技 ×2.5；每次施放回復最大生命 ${ANOMALY_RULES.maxHpHeal * 100}%，${ANOMALY_RULES.cooldownResetChance * 100}% 機率重置所有技能冷卻。`,
  }),
});
