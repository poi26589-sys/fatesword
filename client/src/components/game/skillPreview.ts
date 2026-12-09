import { SKILLS, FUSION_BY_ID } from "../../data/skills.js";
import { anomalyFor } from "../../systems/diceEngine.js";
import { stackedDefinition } from "../../systems/skillStacking.js";
import { LUCKY_COIN_BONUS } from "../../systems/combatEngine.js";

/**
 * Display-only estimates. Does not advance combat or consume random numbers.
 * Same formula as combat's damageAmount: base × 品質 (弱 ×0.7／一般 ×1／強 ×1.5)
 * × 永久倍率 × (1 + 攻擊加成) + 固定加成, then 雙面幸運硬幣.
 * `planning` (獎勵卡、祭壇、黑市): out of battle, only the permanent attack
 * bonus applies — in-battle buffs from the last fight do not carry over.
 */
export function skillPreview(skill: any, player: any = {}, target: any = {}, planning = false) {
  player = player || {};
  const data: any = SKILLS[skill.id]
    ? stackedDefinition(SKILLS[skill.id], skill)
    : FUSION_BY_ID[skill.id] || skill;
  const anomaly = skill.dice ? anomalyFor(skill.dice) : null;
  if (anomaly === "egg")
    return {
      primary: "固定傷害 1",
      secondary: "50% 腳滑暈眩",
      detail: "只丟一次雞蛋，不套用原技能效果或攻擊加成。",
    };
  const q = Number(skill.multiplier) || 1;
  const strong = skill.quality === "strong";
  const casts = anomaly === "doublecast" ? 2 : 1;
  const utility = (base: number) => Math.max(0, Math.round(base * q));
  const bonus = planning
    ? 1 + (Number(player.baseAttackBonus) || (player.evil ? 0.3 : 0))
    : 1 + (Number(player.attackBonus) || 0) + (Number(player.battleAttackBonus) || 0);
  const flat = planning ? 0 : Number(player.flatAttackBonus) || 0;
  const coin =
    (Number(player.items?.luckyCoin) || 0) > 0 &&
    Number.isFinite(Number(skill.total)) &&
    Number(skill.total) % 2 === 0
      ? 1 + LUCKY_COIN_BONUS
      : 1;
  const clumsy = !planning && player.statuses?.clumsy > 0 ? 0.85 : 1;
  const damage = (base: number, extra = 1) =>
    Math.max(
      0,
      Math.round(
        (base * q * (Number(skill.permanentMultiplier) || 1) * bonus + flat) *
          clumsy *
          coin *
          extra
      )
    );
  let primary = "特殊效果";
  let secondary = data.targeting === "all" ? "全體目標" : "單體目標";
  if (data.damage != null) {
    const hits = (strong ? data.strongHits : null) || data.hits || 1;
    const base = (strong ? data.strongDamage : null) || data.damage;
    let extra = 1;
    if (data.bonusTypes?.includes(target?.type))
      extra *= 1 + data.bonusMultiplier;
    if (
      skill.id === "backstab" &&
      (target?.statuses?.burn ||
        target?.statuses?.poison ||
        target?.statuses?.freeze)
    )
      extra *= data.criticalMultiplier;
    const perHit = damage(base, extra);
    primary = `預估傷害 ${perHit * hits * casts}`;
    if (hits > 1)
      secondary = `${perHit} × ${hits * casts} 段${skill.id === "clones" ? " · 隨機" : ""}`;
    else if (casts > 1) secondary = `${perHit} × 2 連發`;
    else if (skill.id === "meteor")
      secondary = strong ? "立即砸下 · 全體" : "蓄力 1 回合 · 全體";
    else if (data.burnDamage) secondary += ` · 燃燒 ${data.burnDamage}`;
    else if (data.poisonStacks) secondary += ` · 劇毒 ${data.poisonStacks} 層`;
  } else if (data.healing != null) {
    primary = `回復 HP ${utility(data.healing) * casts}`;
    secondary = casts > 1 ? "治癒連發兩次" : "不超過最大生命";
  } else if (data.shield != null) {
    primary = `增加護盾 ${utility(data.shield) * casts}`;
    secondary = data.clearNegative ? "清除負面狀態" : "下回合普攻 +4";
  } else if (data.damageReduction != null) {
    primary = `減傷 ${Math.round((strong ? data.strongDamageReduction : data.damageReduction) * 100)}%`;
    secondary = strong ? "反彈一半傷害" : "抵擋下一次傷害";
  } else if (data.attackBonus != null) {
    const low = player.hp < player.maxHp * 0.5 ? data.lowHealthMultiplier : 1;
    primary = `攻擊加成 +${Math.round(data.attackBonus * q * low * 100)}%`;
    secondary = "本場生效 · 不累加";
  } else if (data.evasion != null) {
    primary = `閃避 ${Math.round((strong ? data.strongEvasion : data.evasion) * 100)}%`;
    secondary = `反擊 ${utility(data.counterDamage)}`;
  } else if (data.poisonBurst != null) {
    const stacks = Number(target?.statuses?.poison?.stacks) || 0;
    primary = stacks
      ? `預估傷害 ${damage(data.poisonBurst * stacks) * casts}`
      : `每層毒傷 ${damage(data.poisonBurst)}`;
    secondary = "引爆劇毒 · 凍結";
  }
  if (anomaly === "divine")
    secondary = `自身回復 ${Math.round((player.maxHp || 0) * 0.15)} HP · 30% 重置`;
  return {
    primary,
    secondary,
    detail:
      "傷害為目前品質、永久倍率及攻擊加成的估值，不含護盾吸收、後續狀態傷害或隨機命中；多段為未提前擊殺的總量。",
  };
}
