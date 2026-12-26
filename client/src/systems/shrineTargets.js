/** 牧師試煉【湖中女神與社恐骷髏】 time limit, in seconds. */
export const PRIEST_TRIAL_SECONDS = 20;

/**
 * Cross-class shrine: the player picks which class to steal from, and must
 * pass THAT class's trial. Pure so tests can pin the rules.
 */
export const SHRINE_TARGET_ORDER = Object.freeze([
  "swordsman",
  "mage",
  "priest",
  "assassin",
]);

export const SHRINE_TARGETS = Object.freeze({
  swordsman: Object.freeze({
    name: "劍士",
    trial: "數學題迷宮",
    win: "答對：可選劍士技能，隨機 1 招傷害永久加倍",
    lose: "答錯：學到的技能傷害減半",
  }),
  mage: Object.freeze({
    name: "法師",
    trial: "全黑環境打空手道雞",
    win: "打死：可選法師技能，1/3 機率傷害加倍",
    lose: "沒打死：學到的技能傷害減半",
  }),
  priest: Object.freeze({
    name: "牧師",
    trial: "湖中女神與社恐骷髏",
    win: `${PRIEST_TRIAL_SECONDS} 秒內找回白骨頭：邪惡力量＋暗黑技能＋隨機跨職技能`,
    lose: "超時：被丟出門",
  }),
  assassin: Object.freeze({
    name: "刺客",
    trial: "超社恐派對找鑰匙",
    win: "成功開門：可選刺客技能",
    lose: "社恐爆表：祭壇直接關閉",
  }),
});

/**
 * Targets on offer: all four classes. v7 limits cross-class skills, so the
 * player's own class is always a choice (`own`). A priest who has not chosen a
 * path yet meets the lake trial as the 「黑化誘惑」 option instead.
 */
export function shrineTargetOptions(classId, evil = false, holy = false) {
  // A priest meets the 信仰抉擇 once: after 聖光 or 暗影 it is gone.
  return SHRINE_TARGET_ORDER.map(id => {
    const temptation = id === "priest" && classId === "priest" && !evil && !holy;
    const override =
      id !== "priest"
        ? {}
        : temptation
          ? { win: `${PRIEST_TRIAL_SECONDS} 秒內找回白骨頭：二選一【堅守聖光】或【擁抱暗影】` }
          : { win: `${PRIEST_TRIAL_SECONDS} 秒內找回白骨頭：可選牧師技能（不會黑化）` };
    return { id, ...SHRINE_TARGETS[id], ...override, temptation, own: id === classId };
  });
}

/**
 * Skills the post-trial pick offers. Dark skills are gifts, never picks.
 * Normally only the target class; the fallen priest's bonus draw is open to
 * every class (the 「隨機跨職技能」).
 */
export function shrineSkillPool(target, skills, { bonus = false } = {}) {
  return Object.values(skills).filter(
    skill =>
      skill.classId &&
      skill.classId !== "dark" &&
      !skill.exclusive &&
      (bonus || skill.classId === target)
  );
}
