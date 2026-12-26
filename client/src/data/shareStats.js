/**
 * Ending-card share text: class, total turns, final level, fusion casts.
 * "Final level" is the highest skill level in the final loadout.
 */
export function runSummary(player) {
  const skills = Array.isArray(player?.skills) ? player.skills : [];
  const level = skills.reduce((m, s) => Math.max(m, Number(s?.level) || 1), 1);
  return {
    turns: Number(player?.combatStats?.turns) || 0,
    fusions: Number(player?.combatStats?.fusions) || 0,
    level,
  };
}

export function shareText({ className, evil, player, url, endingTitle = "" }) {
  const s = runSummary(player);
  return [
    "⚔️《機率之劍與魔法》通關！",
    endingTitle ? `📜 結局：【${endingTitle}】` : "",
    `🛡 通關職業：${className}${evil ? "（暗黑覺醒）" : ""}`,
    `⏱ 總回合數：${s.turns} 回合`,
    `⭐ 最終等級：Lv.${s.level}`,
    `✨ 融合技施放：${s.fusions} 次`,
    url ? `🎲 換你來擲骰：${url}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}
