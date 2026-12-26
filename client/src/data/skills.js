/**
 * Data-only definitions for Fate Sword.  Combat code deliberately lives in
 * systems/ so the cards can be rendered, replaced, or serialised independently.
 */

import { CLASS_STATS } from "./balance.js";

export const CLASS_IDS = Object.freeze({
  SWORDSMAN: "swordsman",
  MAGE: "mage",
  PRIEST: "priest",
  ASSASSIN: "assassin",
});

export const SKILL_IDS = Object.freeze({
  SLASH: "slash",
  GUARD: "guard",
  WHIRLWIND: "whirlwind",
  RESOLVE: "resolve",
  FIREBALL: "fireball",
  FROST: "frost",
  MAGIC_SHIELD: "magicshield",
  METEOR: "meteor",
  SMITE: "smite",
  HEAL: "heal",
  SANCTUARY: "sanctuary",
  JUDGMENT: "judgment",
  BACKSTAB: "backstab",
  POISON: "poison",
  SMOKE: "smoke",
  CLONES: "clones",
  SHADOW_LASH: "shadowlash",
  SIPHON: "siphon",
  HOLY_JUDGMENT: "holyjudgment",
});

const skill = definition =>
  Object.freeze({
    icon: "sparkles",
    tags: [],
    targeting: "single",
    damageType: "physical",
    ...definition,
    tags: Object.freeze([...(definition.tags ?? [])]),
  });

export const CLASSES = Object.freeze([
  Object.freeze({
    id: CLASS_IDS.SWORDSMAN,
    name: "劍士",
    hp: CLASS_STATS.swordsman.hp,
    attack: CLASS_STATS.swordsman.attack,
    shield: CLASS_STATS.swordsman.shield,
    tagline: "先砍再說，機率會替你道歉。",
    description: "重裝近戰的可靠選擇，以護盾、反傷和旋風斬把麻煩攪成肉醬。",
    color: "#d97706",
    skills: Object.freeze(["slash", "guard", "whirlwind", "resolve"]),
  }),
  Object.freeze({
    id: CLASS_IDS.MAGE,
    name: "法師",
    hp: CLASS_STATS.mage.hp,
    attack: CLASS_STATS.mage.attack,
    shield: CLASS_STATS.mage.shield,
    tagline: "火球能解決的事，不必浪費第二顆火球。",
    description: "高爆發元素術士，能以冰霜控制戰場，也能讓隕石提前下班。",
    color: "#7c3aed",
    skills: Object.freeze(["fireball", "frost", "magicshield", "meteor"]),
  }),
  Object.freeze({
    id: CLASS_IDS.PRIEST,
    name: "牧師",
    hp: CLASS_STATS.priest.hp,
    attack: CLASS_STATS.priest.attack,
    shield: CLASS_STATS.priest.shield,
    tagline: "神聖的工作是治癒，邪惡的工作是加班。",
    description: "擅長續戰與神聖傷害；若被湖中女神誘惑，還能踏上黑化道路。",
    color: "#0ea5e9",
    skills: Object.freeze(["smite", "heal", "sanctuary", "judgment"]),
  }),
  Object.freeze({
    id: CLASS_IDS.ASSASSIN,
    name: "刺客",
    hp: CLASS_STATS.assassin.hp,
    attack: CLASS_STATS.assassin.attack,
    shield: CLASS_STATS.assassin.shield,
    tagline: "不想聊天，所以先從背後解決問題。",
    description: "以毒、煙霧和分身製造多段爆發，靠沉默和走位維持尊嚴。",
    color: "#475569",
    skills: Object.freeze(["backstab", "poison", "smoke", "clones"]),
  }),
]);

/**
 * All ordinary and dark skills. Values are normal-quality values; the dice
 * multiplier is applied by combatEngine at use time.
 */
export const SKILLS = Object.freeze({
  slash: skill({
    id: "slash",
    name: "重劈斬",
    classId: "swordsman",
    cooldown: 0,
    description: "對單體造成 12 點物理傷害。",
    icon: "sword",
    damage: 12,
  }),
  guard: skill({
    id: "guard",
    name: "鐵壁防禦",
    classId: "swordsman",
    cooldown: 1,
    description: "獲得 10 點護盾，下回合普攻傷害 +4；強效時額外反傷 5。",
    icon: "shield",
    shield: 10,
    nextAttackBonus: 4,
    strongReflect: 5,
    utility: true,
  }),
  whirlwind: skill({
    id: "whirlwind",
    name: "旋風連斬",
    classId: "swordsman",
    cooldown: 1,
    description: "對全體敵人造成 7 點傷害 × 2 次；強效變為 3 次。",
    icon: "sword",
    targeting: "all",
    damage: 7,
    hits: 2,
    strongHits: 3,
  }),
  resolve: skill({
    id: "resolve",
    name: "不屈戰意",
    classId: "swordsman",
    cooldown: 2,
    description:
      "本場戰鬥攻擊力 +40%；生命低於 50% 時效果翻倍，強效額外回復 10。",
    icon: "sparkles",
    attackBonus: 0.4,
    lowHealthMultiplier: 2,
    strongHeal: 10,
    utility: true,
  }),
  fireball: skill({
    id: "fireball",
    name: "火球術",
    classId: "mage",
    cooldown: 0,
    description:
      "對單體造成 18 點火焰傷害，附加燃燒（每回合 3，持續 2 回合）。",
    icon: "flame",
    damage: 18,
    damageType: "fire",
    burnDamage: 3,
    burnDuration: 2,
  }),
  frost: skill({
    id: "frost",
    name: "冰霜新星",
    classId: "mage",
    cooldown: 1,
    description: "對全體造成 10 點冰傷，20% 機率凍結 1 回合；強效為 40%。",
    icon: "snowflake",
    targeting: "all",
    damage: 10,
    damageType: "ice",
    freezeChance: 0.2,
    strongFreezeChance: 0.4,
  }),
  magicshield: skill({
    id: "magicshield",
    name: "魔力護盾",
    classId: "mage",
    cooldown: 1,
    description: "獲得 9 點護盾，並抵擋下一次受到的 60% 傷害；強效為 90% 並反彈一半傷害。",
    icon: "shield",
    barrier: 9,
    damageReduction: 0.6,
    strongDamageReduction: 0.9,
    strongReflectRatio: 0.5,
    utility: true,
  }),
  meteor: skill({
    id: "meteor",
    name: "隕石天降",
    classId: "mage",
    cooldown: 2,
    description: "蓄力 1 回合後對全體造成 34 點毀滅傷害；強效無需蓄力。",
    icon: "sparkles",
    targeting: "all",
    damage: 34,
    damageType: "arcane",
    chargeTurns: 1,
    strongNoCharge: true,
  }),
  smite: skill({
    id: "smite",
    name: "聖光懲擊",
    classId: "priest",
    cooldown: 0,
    description: "造成 11 點神聖傷害，對惡魔與不死系傷害 +50%。",
    icon: "sparkles",
    damage: 11,
    damageType: "holy",
    tags: ["神聖"],
    bonusTypes: Object.freeze(["demon", "undead"]),
    bonusMultiplier: 0.5,
  }),
  heal: skill({
    id: "heal",
    name: "神聖治癒",
    classId: "priest",
    cooldown: 1,
    description: "恢復自身 15 點生命值。",
    icon: "heart",
    tags: ["神聖"],
    healing: 15,
    utility: true,
  }),
  sanctuary: skill({
    id: "sanctuary",
    name: "天使庇護",
    classId: "priest",
    cooldown: 1,
    description: "獲得 12 點護盾，並清除身上所有負面狀態。",
    icon: "shield",
    tags: ["神聖"],
    shield: 12,
    clearNegative: true,
    utility: true,
  }),
  judgment: skill({
    id: "judgment",
    name: "審判之光",
    classId: "priest",
    cooldown: 2,
    description: "對全體造成 14 點神聖傷害，依總傷害的 30% 回復自身生命。",
    icon: "sparkles",
    targeting: "all",
    tags: ["神聖"],
    damage: 14,
    damageType: "holy",
    healRatio: 0.3,
  }),
  backstab: skill({
    id: "backstab",
    name: "背刺",
    classId: "assassin",
    cooldown: 0,
    description: "造成 14 點傷害；目標有中毒、燃燒或凍結時傷害暴擊 2 倍。",
    icon: "sword",
    damage: 14,
    criticalMultiplier: 2,
  }),
  poison: skill({
    id: "poison",
    name: "塗毒匕首",
    classId: "assassin",
    cooldown: 0,
    description: "造成 6 點傷害，附加 3 層劇毒（每層每回合扣 3 血）。",
    icon: "sword",
    damage: 6,
    poisonStacks: 3,
    poisonDamage: 3,
  }),
  smoke: skill({
    id: "smoke",
    name: "煙霧彈",
    classId: "assassin",
    cooldown: 1,
    description: "本回合閃避率 70%（強效 90%），成功閃避時立刻反擊 10 點。",
    icon: "moon",
    evasion: 0.7,
    strongEvasion: 0.9,
    counterDamage: 10,
    utility: true,
  }),
  clones: skill({
    id: "clones",
    name: "影分身亂舞",
    classId: "assassin",
    cooldown: 2,
    description: "隨機攻擊敵人 4 次，每次 5 點；強效為 6 次 × 7 點。",
    icon: "moon",
    damage: 5,
    hits: 4,
    strongDamage: 7,
    strongHits: 6,
  }),
  shadowlash: skill({
    id: "shadowlash",
    name: "暗影鞭笞",
    classId: "priest",
    cooldown: 0,
    description: "造成 11 點暗黑傷害，本場戰鬥自身攻擊力 +2。",
    icon: "moon",
    damage: 11,
    damageType: "dark",
    tags: ["暗黑"],
    flatAttackBonus: 2,
  }),
  siphon: skill({
    id: "siphon",
    name: "靈魂虹吸",
    classId: "priest",
    cooldown: 1,
    description: "造成 9 點暗黑傷害，並吸取等量生命值。",
    icon: "heart",
    damage: 9,
    damageType: "dark",
    tags: ["暗黑"],
    lifesteal: true,
  }),
  // 聖光路線 gift: never offered in shrine pools or the blind box.
  holyjudgment: skill({
    id: "holyjudgment",
    name: "神聖審判",
    classId: "priest",
    exclusive: true,
    cooldown: 2,
    description: "對全體造成 16 點神聖傷害，並施放聖光大治療恢復自身 18 點生命。",
    icon: "sparkles",
    targeting: "all",
    tags: ["神聖"],
    damage: 16,
    damageType: "holy",
    healing: 18,
  }),
});

export const SKILL_LIST = Object.freeze(Object.values(SKILLS));
export const CLASSES_BY_ID = Object.freeze(
  Object.fromEntries(CLASSES.map(entry => [entry.id, entry]))
);

export const FUSION_IDS = Object.freeze({
  FLAMEBLADE: "flameblade",
  TEMPLE_CROSS: "templecross",
  IAI_SATSUJIN: "iaisatsujin",
  CHAOS_CANNON: "chaoscannon",
  POISON_ELEMENTAL_ARRAY: "poisonelementalarray",
  SHADOW_REQUIEM: "shadowrequiem",
});

const fusion = definition =>
  Object.freeze({
    kind: "fusion",
    cooldown: 3,
    tags: ["融合", "終極技"],
    ...definition,
    materials: Object.freeze([...(definition.materials ?? [])]),
    tags: Object.freeze([...(definition.tags ?? ["融合", "終極技"])]),
  });

/**
 * Six extra skills. They never occupy player.skills (the four-card bar).
 * v7: a fusion's TOTAL damage is the caster's base attack × 1.8 (×2.5 with a
 * third class in the bar, less for the awkward pairs — see balance.js). The
 * `damage` / `poisonBurst` printed here are the swordsman ×1.8 reference;
 * combatEngine's fusionView() fills in the real per-hit numbers.
 */
export const FUSIONS = [
  fusion({
    id: FUSION_IDS.FLAMEBLADE,
    name: "烈焰魔劍",
    description: "物理＋火焰雙重全體斬擊（基礎攻 ×1.8），並附加燃燒。",
    icon: "flame",
    materials: ["slash", "fireball"],
    targeting: "all",
    damage: 21.6,
    damageType: "fire",
    burnDamage: 3,
    burnDuration: 2,
  }),
  fusion({
    id: FUSION_IDS.TEMPLE_CROSS,
    name: "聖殿十字斬",
    description: "基礎攻 ×1.8 的神聖物理傷害，將 50% 傷害轉為護盾；牧師黑化時變異。",
    icon: "sparkles",
    materials: ["slash", ["smite", "holyjudgment"]],
    damage: 21.6,
    damageType: "holy",
    shieldRatio: 0.5,
    evilVariantId: "fallenbloodyslash",
    evilVariantName: "墮落血腥斬",
    evilDescription: "基礎攻 ×1.8 的墮落傷害，將 100% 實際傷害轉為吸血。",
  }),
  fusion({
    id: FUSION_IDS.IAI_SATSUJIN,
    name: "居合・瞬獄殺",
    description: "無視敵人防禦與護盾的 4 段暴擊連斬，總傷害為基礎攻 ×1.8。",
    icon: "sword",
    materials: ["whirlwind", "backstab"],
    damage: 5.4,
    hits: 4,
    ignoreShield: true,
    critical: true,
  }),
  fusion({
    id: FUSION_IDS.CHAOS_CANNON,
    name: "光暗混沌炮",
    description: "基礎攻 ×1.8 的全體混沌傷害，並重新隨機刷新所有技能骰子強弱一次。",
    icon: "sparkles",
    materials: [["fireball"], ["judgment", "siphon", "holyjudgment"]],
    targeting: "all",
    damage: 21.6,
    refreshDice: true,
  }),
  fusion({
    id: FUSION_IDS.POISON_ELEMENTAL_ARRAY,
    name: "毒爆元素陣",
    description: "引爆所有劇毒層數，每 3 層造成基礎攻 ×1.8 的冰毒爆發並附加凍結。",
    icon: "snowflake",
    materials: ["frost", "poison"],
    targeting: "all",
    poisonBurst: 7.2,
    freeze: true,
  }),
  fusion({
    id: FUSION_IDS.SHADOW_REQUIEM,
    name: "暗影安魂曲",
    description:
      "5 段靈魂穿刺，總傷害為基礎攻 ×1.8；若擊殺任一敵人則回復最大生命的 25%。",
    icon: "moon",
    materials: [["smite", "shadowlash"], "clones"],
    damage: 4.32,
    hits: 5,
    healOnKill: 0.25,
    soulPierce: true,
  }),
];

export const FUSION_BY_ID = Object.freeze(
  Object.fromEntries(FUSIONS.map(entry => [entry.id, entry]))
);
export const FUSION_DATA = FUSIONS;

// Named exports make UI code and tests independent of the chosen collection shape.
export const FLAMEBLADE_ID = FUSION_IDS.FLAMEBLADE;
export const TEMPLE_CROSS_ID = FUSION_IDS.TEMPLE_CROSS;
export const IAI_SATSUJIN_ID = FUSION_IDS.IAI_SATSUJIN;
export const CHAOS_CANNON_ID = FUSION_IDS.CHAOS_CANNON;
export const POISON_ELEMENTAL_ARRAY_ID = FUSION_IDS.POISON_ELEMENTAL_ARRAY;
export const SHADOW_REQUIEM_ID = FUSION_IDS.SHADOW_REQUIEM;
