/** 狀態標籤中文對照表: what each battle status looks like on the plates. */
const pct = n => `${n > 0 ? "+" : ""}${Math.round(n * 100)}%`;
const turns = v => (Number(v?.remaining) > 0 ? `（${v.remaining} 回合）` : "");

/** key → text of the pill; anything not listed is internal and stays hidden. */
export const STATUS_LABELS = Object.freeze({
  burn: v => `燃燒 ${v.damage ?? ""}${turns(v)}`,
  poison: v => `劇毒 ${v.stacks ?? 1} 層`,
  frozen: () => "凍結",
  freeze: () => "凍結",
  stunned: v => `暈眩 ${Number(v) || 1}`,
  calm: () => "收斂殺氣",
  confused: () => "困惑",
  magicShield: v => `魔力護盾 -${Math.round((Number(v.reduction) || 0) * 100)}%`,
  guard: () => "鐵壁",
  smoke: v => `煙霧 ${Math.round((Number(v.chance) || 0) * 100)}%`,
  copy: v => `偷學：${v.definition?.name ?? "技能"}`,
  meteorCharge: () => "隕石蓄力",
  resolve: () => "不屈戰意",
  invulnerable: v => `無敵 ${Number(v) || 1}`,
  clumsy: v => `手忙腳亂 ${Number(v) || 1}`,
  empower: () => "首招 ×2",
  pep: () => "下一招 ×1.5",
  oddDie: v => `奇葩骰 ${v}`,
  croak: () => "咕呱",
  goodDeed: () => "好人好報",
  cooldownCut: v => `冷卻 -${v}`,
  critBonus: v => `暴擊 ${pct(v)}`,
  firstTurnPoints: v => `首回合點數 ${v > 0 ? "+" : ""}${v}`,
  firstTurnDamage: v => `首回合傷害 ${pct(v)}`,
});

/** Active statuses → [{ key, label }]. */
export function statusPills(statuses) {
  return Object.entries(statuses ?? {}).flatMap(([key, value]) => {
    if (!value || !STATUS_LABELS[key]) return [];
    if (typeof value === "number" && value < 0 && !key.startsWith("firstTurn")) return [];
    return [{ key, label: STATUS_LABELS[key](value) }];
  });
}
