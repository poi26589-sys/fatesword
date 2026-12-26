import { SKILLS, FUSION_BY_ID } from "../../data/skills.js";
import { anomalyFor } from "../../systems/diceEngine.js";
import { stackedDefinition } from "../../systems/skillStacking.js";
import { LUCKY_COIN_BONUS, MEDLEY_DAMAGE, PARITY_BONUS } from "../../systems/combatEngine.js";
import { DARK_BONUS, PAIR_BONUS, PLATE_BONUS, classFactor } from "../../data/balance.js";
import { UTILITY_MULTIPLIER_CAP } from "../../systems/skillStacking.js";

/**
 * Display-only estimates. Does not advance combat or consume random numbers.
 * Same formula as combat's damageAmount: base × 點數倍率 (0／0.7／1／1.5／2.2／2.5)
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
      primary: "打空・傷害 0",
      secondary: "50% 腳滑暈眩",
      detail: "只丟一次雞蛋，不套用原技能效果或攻擊加成。",
    };
  const rolled = Number(skill.multiplier);
  const q = Number.isFinite(rolled) ? rolled : 1;
  const strong = skill.quality === "strong";
  const casts = anomaly === "doublecast" ? 2 : 1;
  const utility = (base: number) => Math.max(0, Math.round(base * Math.min(UTILITY_MULTIPLIER_CAP, q)));
  const bonus = planning
    ? 1 + (Number(player.baseAttackBonus) || (player.evil ? DARK_BONUS : 0))
    : 1 + (Number(player.attackBonus) || 0) + (Number(player.battleAttackBonus) || 0);
  const flat = planning ? Number(player.baseFlatAttack) || 0 : Number(player.flatAttackBonus) || 0;
  const coin =
    (Number(player.items?.luckyCoin) || 0) > 0 &&
    Number.isFinite(Number(skill.total)) &&
    Number(skill.total) % 2 === 0
      ? 1 + LUCKY_COIN_BONUS
      : 1;
  const odd = Number(player.items?.oddCharm) > 0 && Number(skill.total) % 2 === 1 ? 1 + PARITY_BONUS : 1;
  const plate = Number(player.items?.plate) > 0 ? 1 + PLATE_BONUS : 1;
  const pair = player.perks?.pairPower && skill.dice && skill.dice[0] === skill.dice[1] ? 1 + PAIR_BONUS : 1;
  const cross = classFactor(player.classId, SKILLS[skill.id]?.classId);
  const four = new Set((player.skills ?? []).map((s: any) => SKILLS[s.id]?.classId)).size >= 4;
  const clumsy = !planning && player.statuses?.clumsy > 0 ? 0.85 : 1;
  const damage = (base: number, extra = 1) =>
    Math.max(
      0,
      Math.round(
        (base * q * cross * (Number(skill.permanentMultiplier) || 1) * bonus + flat) *
          clumsy *
          odd *
          plate *
          pair *
          coin *
          extra
      )
    );
  let primary = "特殊效果";
  let secondary = data.targeting === "all" ? "全體目標" : "單體目標";
  if (data.damage != null) {
    const hits = (strong ? data.strongHits : null) || data.hits || 1;
    const base = ((strong ? data.strongDamage : null) || data.damage) + (four ? MEDLEY_DAMAGE / hits : 0);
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
    secondary = `護盾 +${utility(data.barrier ?? 0)} · ${strong ? "反彈一半" : "擋下一擊"}`;
  } else if (data.attackBonus != null) {
    const low = player.hp < player.maxHp * 0.5 ? data.lowHealthMultiplier : 1;
    primary = `攻擊加成 +${Math.round(data.attackBonus * Math.min(UTILITY_MULTIPLIER_CAP, q) * low * 100)}%`;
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
