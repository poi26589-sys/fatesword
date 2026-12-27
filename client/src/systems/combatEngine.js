import { CLASSES, CLASSES_BY_ID, FUSIONS, SKILLS } from "../data/skills.js";
import { ANOMALY_RULES, ANOMALIES } from "../data/anomalies.js";
import { diceResult, rollDice } from "./diceEngine.js";
import { battleRolls } from "./rollEngine.js";
import {
  BALANCE_LAW,
  BOSS_STATS,
  CLASS_STATS,
  DARK_BONUS,
  ELITE_STATS,
  MOB_RANGE,
  PAIR_BONUS,
  PAIR_SHARE,
  PLATE_BONUS,
  TUTORIAL_STATS,
  attackBase,
  classFactor,
  fusionTier,
} from "../data/balance.js";
import { MASTERY_QUIPS, MASTERY_RULES } from "../data/masteryQuips.js";
import { BATTLE_ITEMS } from "../data/battleItems.js";
import { monsterClan } from "../data/cast.js";
import {
  GROWTH_FIELDS,
  UTILITY_MULTIPLIER_CAP,
  effectiveCooldown,
  rerollKeepingGrowth,
  stackSkill,
  gainExp,
  masteryPassive,
  stackValue,
  stackedDefinition,
  withPower,
  faceFromRoll,
} from "./skillStacking.js";
import {
  AFFINITY_CLOSE,
  MONSTER_RULES,
  ROMANCE_RULES,
  SUNGLASSES_KEY,
  applyAffinity,
  candyReady,
  cheerleaderReady,
  enemyDamageMultiplier,
  monsterMood,
  monsterTalkBonus,
  monsterValue,
  romanceOf,
  satanHoldsBack,
  slipperIncoming,
} from "./affinity.js";

const BASIC_ATTACK = Object.freeze({
  id: "basic",
  name: "普通攻擊",
  cooldown: 0,
  damage: 6,
  damageType: "physical",
  targeting: "single",
});

const ENEMY_NODES = [
  [{ id: "slime", name: "機率史萊姆", hp: 34, attack: 5, type: "slime" }],
  [{ id: "goblin", name: "迷路哥布林", hp: 42, attack: 6, type: "beast" }],
  [{ id: "bat", name: "欠打蝙蝠", hp: 30, attack: 5, type: "beast" }],
  [{ id: "skeleton", name: "社恐骷髏兵", hp: 48, attack: 7, type: "undead" }],
  [{ id: "wraith", name: "冷笑怨靈", hp: 58, attack: 8, type: "undead" }],
  [{ id: "cultist", name: "機率邪教徒", hp: 50, attack: 7, type: "human" }],
  [
    { id: "imp-a", name: "失戀小惡魔甲", hp: 40, attack: 7, type: "demon" },
    { id: "imp-b", name: "失戀小惡魔乙", hp: 40, attack: 7, type: "demon" },
  ],
  [{ id: "elite", name: "王城守門精英", hp: 105, attack: 11, type: "demon" }],
  [
    {
      id: "kingguard",
      name: "魔王城最後守衛",
      hp: 150,
      attack: 12,
      type: "undead",
    },
  ],
  [
    {
      id: "kingnapper",
      name: "深情撒旦",
      hp: 180,
      attack: 13,
      type: "demon",
    },
  ],
];

/**
 * Route encounters (the chapter map's battle / elite / boss nodes).
 * v7: a normal foe's HP / attack come from its chapter's range
 * (balance.js MOB_RANGE); `tough` / `fierce` (0～1) place it inside the range.
 * Elites and bosses use the fixed ELITE_STATS / BOSS_STATS.
 */
const FOES = {
  goblin: { name: "迷路哥布林", tough: 0.35, fierce: 0.2, type: "beast" },
  slime: { name: "機率史萊姆", tough: 0, fierce: 0, type: "slime" },
  wolf: { name: "暗影魔狼", tough: 0.25, fierce: 0.5, type: "beast" },
  skeleton: { name: "社恐骷髏兵", tough: 0.7, fierce: 0.6, type: "undead" },
  wraith: { name: "冷笑怨靈", tough: 1, fierce: 0.8, type: "undead" },
  cultist: { name: "機率邪教徒", tough: 0.6, fierce: 1, type: "human" },
  imp: { name: "失戀小惡魔", tough: 0.4, fierce: 0.6, type: "demon" },
  // 第二章 古代遺蹟溫泉鄉
  duckslime: { name: "泡泡鴨鴨史萊姆", tough: 0.1, fierce: 0, type: "slime" },
  monkey: { name: "溫泉饅頭猴", tough: 0.3, fierce: 0.5, type: "beast" },
  toad: { name: "石蛙地藏", tough: 1, fierce: 0, type: "beast" },
  eggslime: { name: "溫泉蛋火球", tough: 0, fierce: 1, type: "slime" },
  oni: { name: "搓澡赤鬼", tough: 0.8, fierce: 1, type: "demon" },
  deer: { name: "竹筒水鹿", tough: 0.5, fierce: 0.5, type: "beast" },
  // 第三章 魔王城甜蜜寢宮
  maid: { name: "骷髏女僕長", tough: 0.4, fierce: 0.25, type: "undead" },
  letterbat: { name: "情書蝙蝠", tough: 0, fierce: 0.25, type: "beast" },
  cake: { name: "婚禮蛋糕寶箱怪", tough: 1, fierce: 0.75, type: "demon" },
  pillowghost: { name: "抱枕幽靈", tough: 0.5, fierce: 0, type: "undead" },
  secretary: { name: "魔王秘書官", tough: 0.6, fierce: 1, type: "demon" },
  heartknight: { name: "愛心黑騎士", tough: 0.9, fierce: 0.5, type: "demon" },
  cerberus: { name: "撒嬌地獄三頭犬", tough: 0.7, fierce: 0.75, type: "beast" },
  // v7 支線強制戰鬥
  angryguard: { name: "怒火溫泉衛兵", tough: 1, fierce: 1, type: "demon" },
  revengemonkey: { name: "溫泉猴妖復仇隊", tough: 0.6, fierce: 0.8, type: "beast" },
  peepedslime: { name: "被看光光的憤怒史萊姆", tough: 0.5, fierce: 1, type: "slime" },
};
const foe = (kind, id, name) => ({ id, ...FOES[kind], ...(name ? { name } : {}) });
const elite = (id, name, type) => ({ id, name, type, rank: "elite" });
/**
 * Boss second phase: the first time HP drops to `at` × max, the boss gains
 * a shield and +attack for a few of its turns (anti one-shot drama).
 */
export const CHICKEN_PHASE2 = Object.freeze({
  at: 0.35,
  shield: 12,
  attack: 2,
  turns: 2,
  line: "咕咕噠！熱身結束——燃燒吧，必勝雞冠鬥氣！",
  comic: "必勝雞冠鬥氣!!",
});
/** 九尾狐娘: 高閃避, then 魅惑霧氣 at half HP (more evasion + a dazed turn). */
export const FOX_PHASE2 = Object.freeze({
  at: 0.5,
  shield: 0,
  attack: 2,
  turns: 3,
  evasion: 0.35,
  charm: 1,
  line: "呵呵～人家要認真起來囉？魅惑霧氣，全開～",
  comic: "♨️ 魅惑霧氣!!",
});
/** 完全體撒旦: 寵妻守護護盾 at the start and again at half HP, plus 愛心雷射. */
export const SATAN_PHASE2 = Object.freeze({
  at: 0.5,
  shield: 40,
  attack: 4,
  turns: 2,
  line: "誰都不准打擾本王的蜜月！寵妻守護護盾——全開！",
  comic: "💗 寵妻守護!!",
});
export const SATAN_RULES = Object.freeze({ openingShield: 30, laserEvery: 3, laserDamage: 8, giftAttack: 0.15 });

export const ENCOUNTERS = Object.freeze({
  /** 序章教學靶: HP 30 ／ 攻擊 4. */
  strayslime: [{ id: "slime", name: "迷途小史萊姆", type: "slime", fixed: TUTORIAL_STATS }],
  goblin: [foe("goblin", "goblin")],
  slime: [foe("slime", "slime")],
  slimes: [foe("slime", "slime-a", "史萊姆哥哥"), foe("slime", "slime-b", "史萊姆妹妹")],
  wolf: [foe("wolf", "wolf")],
  wolves: [foe("wolf", "wolf-a", "失戀魔狼甲"), foe("wolf", "wolf-b", "失戀魔狼乙")],
  skeleton: [foe("skeleton", "skeleton")],
  bones: [foe("skeleton", "skeleton-a", "泡湯骷髏甲"), foe("skeleton", "skeleton-b", "泡湯骷髏乙")],
  boneandwolf: [foe("skeleton", "skeleton"), foe("wolf", "wolf-b", "骷髏的狗")],
  wraith: [foe("wraith", "wraith")],
  wraiths: [foe("wraith", "wraith-a", "冷笑怨靈甲"), foe("wraith", "wraith-b", "冷笑怨靈乙")],
  cultist: [foe("cultist", "cultist")],
  cultists: [foe("cultist", "cultist-a", "泡湯邪教徒甲"), foe("cultist", "cultist-b", "泡湯邪教徒乙")],
  imps: [foe("imp", "imp-a", "失戀小惡魔甲"), foe("imp", "imp-b", "失戀小惡魔乙")],
  gargoyle: [elite("gargoyle", "石像鬼攝影師", "demon")],
  wraithlord: [elite("wraithlord", "怨靈抗議團長", "undead")],
  chickenboss: [
    { id: "chickenboss", name: "空手道公雞宗師", type: "beast", rank: "boss", phase2: CHICKEN_PHASE2 },
  ],
  wolfking: [elite("wolfking", "溫泉守護魔狼王", "beast")],
  onsenboss: [elite("onsenboss", "怨靈老闆娘", "undead")],
  elite: [elite("elite", "王城守門精英", "demon")],
  // ---- 第二章 ----
  duckslime: [foe("duckslime", "duckslime")],
  ducks: [foe("duckslime", "duckslime-a", "鴨鴨史萊姆甲"), foe("duckslime", "duckslime-b", "鴨鴨史萊姆乙")],
  monkey: [foe("monkey", "monkey")],
  monkeys: [foe("monkey", "monkey-a", "饅頭猴哥哥"), foe("monkey", "monkey-b", "饅頭猴弟弟")],
  toad: [foe("toad", "toad")],
  eggslime: [foe("eggslime", "eggslime")],
  oni: [foe("oni", "oni")],
  deer: [foe("deer", "deer")],
  tanuki: [elite("tanuki", "溫泉攝影狗仔妖精", "beast")],
  duckking: [elite("duckking", "黃金鴨子澡盆戰車", "slime")],
  foxboss: [
    {
      id: "foxboss",
      name: "溫泉鄉大女將・九尾狐娘",
      type: "demon",
      rank: "boss",
      evasion: 0.2,
      phase2: FOX_PHASE2,
    },
  ],
  // ---- 第三章 ----
  maidbat: [foe("maid", "maid"), foe("letterbat", "letterbat")],
  cakemimic: [foe("cake", "cakemimic")],
  pillowghost: [foe("pillowghost", "pillowghost")],
  secretary: [foe("secretary", "secretary")],
  cerberus: [foe("cerberus", "cerberus")],
  heartknight: [foe("heartknight", "heartknight")],
  planner: [elite("planner", "魔王軍首席婚禮企劃師", "demon")],
  general: [elite("general", "傲嬌龍人總司令", "demon")],
  satanboss: [
    {
      id: "satanboss",
      name: "戀愛腦完全體・猛男大魔王撒旦",
      type: "demon",
      rank: "boss",
      final: true,
      phase2: SATAN_PHASE2,
    },
  ],
  // ---- 支線加戰 ----
  /** 莉莉絲 ≤ -3 or SQ-07B. */
  debtcollector: [{ id: "debtcollector", name: "皇家討債刺客", tough: 0.6, fierce: 0.6, type: "human" }],
  angryguard: [foe("angryguard", "oni", "怒火溫泉衛兵")],
  revengemonkeys: [
    foe("revengemonkey", "monkey-a", "溫泉猴妖復仇隊・隊長"),
    foe("revengemonkey", "monkey-b", "溫泉猴妖復仇隊・隊員"),
  ],
  peepedslime: [foe("peepedslime", "duckslime", "被看光光的憤怒史萊姆")],
  kingguard: [elite("kingguard", "魔王城最後守衛", "undead")],
});

const between = ([lo, hi], at) => Math.round(lo + (hi - lo) * Math.max(0, Math.min(1, Number(at) || 0)));

/** Enemies for a route encounter key in a given chapter (v7 balance sheet). */
export function encounterEnemies(key, chapter = 1) {
  const list = ENCOUNTERS[key] ?? ENCOUNTERS.goblin;
  const ch = MOB_RANGE[chapter] ? chapter : 1;
  return list.map(({ tough, fierce, fixed, ...enemy }) => {
    if (fixed) return { ...enemy, ...fixed };
    if (enemy.rank === "boss") return { ...enemy, ...BOSS_STATS[enemy.id] };
    if (enemy.rank === "elite") return { ...enemy, ...ELITE_STATS[ch] };
    // Two foes at once share one foe's budget, so a pair is not a double fight.
    const share = list.length > 1 ? PAIR_SHARE : 1;
    return {
      ...enemy,
      hp: Math.round(between(MOB_RANGE[ch].hp, tough) * share),
      attack: Math.max(1, Math.round(between(MOB_RANGE[ch].attack, fierce) * share)),
    };
  });
}

const HOLY_TAGS = new Set(["神聖", "holy"]);
/** Road-event modifiers: first-turn clumsiness and the 紅心王后護身符 crit. */
export const CLUMSY_PENALTY = 0.15;
export const HEART_QUEEN_CRIT = Object.freeze({ chance: 0.2, multiplier: 1.5 });
/** 雙面幸運硬幣 relic: even dice totals deal +20%. */
export const LUCKY_COIN_BONUS = 0.2;
/** 困惑 (SQ-28): one softer enemy attack. */
export const CONFUSED_PENALTY = 0.15;
/** ACH-18 四職大雜燴 and ACH-16 the 80-point dark blow. */
export const MEDLEY_DAMAGE = 3;
export const DARK_CRIT_DAMAGE = 80;
/** 高仿貓咪頸枕: shield at the start of every fight. */
export const FAKE_PILLOW_SHIELD = 15;
/** SQ-14A: 別西卜 cheers from the ringside in the final fight. */
export const PILLOW_CHEER_HEAL = 6;
/** 女神啦啦隊: once per fight, a 1～5 cast gets +2 on one die. */
export const CHEER = Object.freeze({ min: 1, max: 5, points: 2 });
/** 全奇數幸運符 (damage) and 全偶數暴擊章 (crit chance). */
export const PARITY_BONUS = 0.2;
/** 咕呱狀態: the frog turn's evasion. */
export const CROAK_EVASION = 0.5;
/** 戰鬥嘴遁: total needed on two dice (撒旦 ≥ 11), the same in all three chapters. */
export const PERSUADE_TARGETS = Object.freeze({ mob: 9, elite: 10, boss: 11 });
/** 魔物好感度 a won 嘴遁 earns in the chapter it happens in: any success, or a 雙六. */
export const PERSUADE_AFFINITY = Object.freeze({ success: 1, doubleSix: 2 });
const NEGATIVE_STATUS_KEYS = ["burn", "poison", "frozen", "freeze"];

/** Build one four-card skill entry from a dice result. */
export function makeSkill(id, roll, permanentMultiplier = 1) {
  const definition = SKILLS[id];
  if (!definition) throw new Error(`Unknown base skill: ${id}`);
  const resolvedRoll = normaliseRoll(roll);
  return {
    id,
    displayName:
      resolvedRoll.anomaly === ANOMALIES.egg.id ? "丟生雞蛋" : definition.name,
    quality: resolvedRoll.quality,
    multiplier: resolvedRoll.multiplier,
    dice: [...resolvedRoll.dice],
    total: resolvedRoll.total,
    anomaly: resolvedRoll.anomaly,
    permanentMultiplier: Number.isFinite(permanentMultiplier)
      ? permanentMultiplier
      : 1,
    cooldownLeft: 0,
  };
}

/**
 * Create a player. initialSkills can be IDs, [id, roll] tuples, or skill
 * entries/roll objects supplied by the altar. IDs omitted from the argument
 * use the class's first two skills and are rolled here.
 */
export function createPlayer(classId, initialSkills) {
  const classDefinition = CLASSES_BY_ID[classId] ?? CLASSES[0];
  const requested =
    Array.isArray(initialSkills) && initialSkills.length > 0
      ? initialSkills
      : classDefinition.skills.slice(0, 2);
  const skills = requested.slice(0, 4).map(spec => skillFromInput(spec));

  return {
    classId: classDefinition.id,
    name: classDefinition.name,
    hp: classDefinition.hp,
    maxHp: classDefinition.hp,
    shield: 0,
    skills,
    permanentMultiplier: 1,
    evil: false,
    attackBonus: 0,
    baseAttackBonus: 0,
    flatAttackBonus: 0,
    battleAttackBonus: 0,
    statuses: {},
    fusionCooldowns: {},
    holyLocked: false,
  };
}

/**
 * Create a fresh battle and copy the player's skill quality/cards.
 * `nodeIndex` is a legacy 0-9 index, or a route encounter key (with
 * `chapter` for scaling), e.g. createCombat(p, "chickenboss", { chapter: 1 }).
 */
export function createCombat(player, nodeIndex = 0, { chapter = 1, label, extra = null } = {}) {
  const battlePlayer = clone(player ?? createPlayer("swordsman"));
  battlePlayer.maxHp = Number.isFinite(battlePlayer.maxHp)
    ? battlePlayer.maxHp
    : 1;
  battlePlayer.hp = Math.max(
    0,
    Math.min(battlePlayer.maxHp, battlePlayer.hp ?? battlePlayer.maxHp)
  );
  battlePlayer.shield = startingShield(battlePlayer);
  battlePlayer.statuses = {};
  battlePlayer.attackBonus = Number.isFinite(battlePlayer.baseAttackBonus)
    ? battlePlayer.baseAttackBonus
    : battlePlayer.evil
      ? DARK_BONUS
      : 0;
  battlePlayer.battleAttackBonus = 0;
  battlePlayer.flatAttackBonus = Number(battlePlayer.baseFlatAttack) || 0;
  battlePlayer.fusionCooldowns = {};
  battlePlayer.skills = (battlePlayer.skills ?? []).map(entry => ({
    ...entry,
    cooldownLeft: 0,
    permanentMultiplier: Number.isFinite(entry.permanentMultiplier)
      ? entry.permanentMultiplier
      : 1,
  }));

  // One-shot buffs earned outside combat (road events) are spent here.
  const buffLog = [];
  const buffs = battlePlayer.pendingBattleBuffs;
  delete battlePlayer.pendingBattleBuffs;
  if (buffs) {
    const attack = Number(buffs.attackBonus) || 0;
    const shield = Math.round(Number(buffs.shield) || 0);
    const invulnerable = Math.floor(Number(buffs.invulnerableTurns) || 0);
    if (attack > 0) {
      battlePlayer.battleAttackBonus += attack;
      buffLog.push(`憤怒之力：本場攻擊力 +${Math.round(attack * 100)}%。`);
    }
    if (shield > 0) {
      battlePlayer.shield += shield;
      buffLog.push(`開場護盾 +${shield}。`);
    }
    if (invulnerable > 0) {
      battlePlayer.statuses.invulnerable = invulnerable;
      buffLog.push(`無敵護盾：前 ${invulnerable} 回合不受任何傷害。`);
    }
    if (buffs.empowerFirst) {
      battlePlayer.statuses.empower = true;
      buffLog.push("果凍豆能量：本場第一招技能 ×2 強效！");
    }
    const clumsy = Math.floor(Number(buffs.clumsyTurns) || 0);
    if (clumsy > 0) {
      battlePlayer.statuses.clumsy = clumsy;
      buffLog.push(`還在擔心別西卜：首回合手忙腳亂，傷害 -${Math.round(CLUMSY_PENALTY * 100)}%。`);
    }
  }
  applyEventBuffs(battlePlayer, buffs ?? {}, buffLog);

  const byKey = typeof nodeIndex === "string";
  const safeNode = byKey
    ? 0
    : Math.max(
        0,
        Math.min(ENEMY_NODES.length - 1, Math.floor(Number(nodeIndex) || 0))
      );
  const roster = byKey ? encounterEnemies(nodeIndex, chapter) : [...ENEMY_NODES[safeNode]];
  // 額外加戰 (SQ-07B): somebody else joins this fight.
  // Never a second copy of the same foe, never beside a 關底 Boss.
  if (extra && ENCOUNTERS[extra] && !roster.some(enemy => enemy.id === extra || enemy.rank === "boss"))
    roster.push(...encounterEnemies(extra, chapter));
  const enemies = roster.map(enemy => ({
    ...enemy,
    maxHp: enemy.hp,
    shield: 0,
    statuses: {},
  }));

  const enemyRage = Number(buffs?.enemyAttack) || 0;
  if (enemyRage > 0) {
    enemies.forEach(enemy => (enemy.attackBonus = (Number(enemy.attackBonus) || 0) + enemyRage));
    buffLog.push(`敵人氣勢高漲：本場敵方攻擊 +${Math.round(enemyRage * 100)}%。`);
  }
  if (buffs?.enemyConfused) {
    enemies.forEach(enemy => (enemy.statuses.confused = 1));
    buffLog.push(`敵人聽不懂你在帥什麼：困惑 1 回合（攻擊 -${Math.round(CONFUSED_PENALTY * 100)}%）。`);
  }

  // ---- v1.0 三陣營好感度 → battle modifiers ----
  const romance = romanceOf(battlePlayer);
  const isFinal = enemies.some(enemy => enemy.final);
  const rageMultiplier = enemyDamageMultiplier(romance);
  if (rageMultiplier > 1) {
    enemies.forEach(enemy => (enemy.romanceMultiplier = rageMultiplier));
    buffLog.push(`⚠️ 魔王的醋罈子打翻了！全魔物狂暴：攻擊傷害 ×${rageMultiplier}！`);
  }
  if (romance.heartMode) {
    enemies.forEach(enemy => (enemy.heart = true));
    buffLog.push(
      Number(battlePlayer.items?.[SUNGLASSES_KEY]) > 0
        ? "💖 魔物切換為愛心閃光攻擊模式……但你戴著抗閃光墨鏡，完全免疫！"
        : `💖 魔物切換為愛心閃光攻擊模式！沒戴墨鏡，每次被打會被閃瞎額外 -${ROMANCE_RULES.heartBlindDamage} HP。`
    );
  }
  if (isFinal && satanHoldsBack(romance)) {
    enemies.forEach(enemy => enemy.final && (enemy.statuses.calm = 1));
    buffLog.push("😈 撒旦：「看在你的份上……第一回合本王收斂殺氣。」");
  }
  if (isFinal && slipperIncoming(romance)) {
    const index = battlePlayer.skills.findIndex(entry => Math.max(...(entry.dice ?? [0])) > 0);
    if (index >= 0) {
      const entry = battlePlayer.skills[index];
      const [a, b] = entry.dice;
      const roll = a >= b ? diceResult(Math.max(0, a - ROMANCE_RULES.slipperPenalty), b) : diceResult(a, Math.max(0, b - ROMANCE_RULES.slipperPenalty));
      battlePlayer.skills[index] = withPower({ ...entry, ...faceFromRoll(entry.id, roll, entry) });
      buffLog.push(`🩴 別西卜從場邊丟拖鞋！「${SKILLS[entry.id]?.name ?? entry.id}」的一顆骰子 -${ROMANCE_RULES.slipperPenalty}。`);
    }
  }

  delete battlePlayer.wonByTalk;
  if (isFinal) applyFinalBattle(battlePlayer, enemies, buffLog);
  if (enemies.some(enemy => enemy.id === "chickenboss") && battlePlayer.perks?.chickenGrudge) {
    battlePlayer.statuses.firstTurnDamage = (Number(battlePlayer.statuses.firstTurnDamage) || 0) + 0.15;
    buffLog.push("🐓 被踢醒的鬥志：首回合傷害 +15%！");
  }

  const state = {
    player: battlePlayer,
    enemies,
    nodeIndex: safeNode,
    chapter,
    turn: 1,
    log: [
      `${label ?? `第 ${safeNode + 1} 區`}：${enemies.map(enemy => enemy.name).join("、")} 出現了！`,
      ...buffLog,
    ],
    comicEvents: [],
    phase: "player",
    fusionCooldowns: {},
    /** v7: medal ids earned inside this fight (the page awards them). */
    medals: [],
    /** v7: live-roll totals of the latest turns, for 【獨立事件的連續劇】. */
    liveTotals: [],
    cheerUsed: false,
    persuadeUsed: false,
    itemTurn: 0,
  };
  // 泡太久頭暈 (SQ-17): the enemies get one free round.
  if (Number(buffs?.stunned) > 0) {
    addLog(state, "♨️ 泡太久頭暈：開場暈眩 1 回合，敵人先動手！");
    enemyTurn(state);
    state.turn += 1;
  }
  return state;
}

/**
 * Execute one player action and, if it succeeds and enemies remain, immediately
 * run the complete enemy phase. The input object is never mutated.
 */
export function useSkill(state, skillId, targetId, forced) {
  if (!state || !state.player || state.phase !== "player") return state;
  const next = clone(state);
  next.comicEvents = [];
  if (next.player.statuses?.croak) return croakTurn(next);
  if (Number(next.player.statuses?.frozen) > 0) return frozenTurn(next);
  preparePlayerTurn(next, skillId);

  if (next.player.statuses?.meteorCharge) {
    resolvePendingMeteor(next);
    if (aliveEnemies(next).length === 0) {
      next.phase = "won";
      addLog(next, "蓄力隕石清空了敵人，這場戰鬥結束。");
      return next;
    }
  }

  const fusion = resolveFusionForUse(next.player, skillId);
  const baseDefinition =
    skillId === "basic" ? BASIC_ATTACK : (fusion ?? SKILLS[skillId]);
  if (!baseDefinition) return addLog(next, `找不到技能「${skillId}」。`);

  const isFusion = Boolean(fusion);
  const entryIndex = next.player.skills.findIndex(
    entry => entry.id === skillId
  );
  const entry = entryIndex >= 0 ? next.player.skills[entryIndex] : null;

  if (!isFusion && skillId !== "basic") {
    if (!entry)
      return addLog(next, `技能「${baseDefinition.name}」不在技能欄中。`);
    if (entry.locked || (next.player.evil && hasHolyTag(baseDefinition))) {
      return addLog(
        next,
        `${baseDefinition.name} 已被神聖鎖定，邪惡的你用不了。`
      );
    }
    if (entry.cooldownLeft > 0) {
      return addLog(
        next,
        `${baseDefinition.name} 還要冷卻 ${entry.cooldownLeft} 回合。`
      );
    }
  }

  if (isFusion) {
    const left = next.fusionCooldowns?.[fusion.baseId ?? fusion.id] ?? 0;
    if (left > 0) return addLog(next, `${fusion.name} 還要冷卻 ${left} 回合。`);
  }

  let actionSkill = entry
    ? deriveStoredSkill(entry)
    : makeActionRoll(skillId, forced, isFusion || skillId === "basic");
  if (forced != null && skillId !== "basic" && entry) {
    actionSkill = { ...entry, ...normaliseRoll(forced) };
    actionSkill.displayName = displayNameFor(actionSkill, baseDefinition);
    next.player.skills[entryIndex] = actionSkill;
  } else if (forced != null && skillId === "basic") {
    actionSkill = {
      ...makeActionRoll("basic", forced),
      permanentMultiplier: 1,
    };
  }
  if (!actionSkill || !Number.isFinite(actionSkill.multiplier)) {
    actionSkill = makeActionRoll(
      skillId,
      undefined,
      isFusion || skillId === "basic"
    );
  }
  if (!isFusion && skillId !== "basic" && entryIndex >= 0) {
    next.player.skills[entryIndex] = actionSkill;
  }
  if (isFusion) {
    actionSkill = {
      ...actionSkill,
      permanentMultiplier: Number(fusion.permanentMultiplier) || 1,
    };
  }

  let actionDefinition = isFusion
    ? { ...fusion, baseId: fusion.baseId ?? fusion.id }
    : stackedDefinition(baseDefinition, actionSkill);
  // 四職大雜燴: four classes in the bar → +3 base damage on every skill.
  if (skillId !== "basic" && actionDefinition.damage != null && holdsAllClasses(next.player)) {
    actionDefinition = {
      ...actionDefinition,
      damage: actionDefinition.damage + MEDLEY_DAMAGE / (Number(actionDefinition.hits) || 1),
    };
  }
  // First-turn points, the odd die, 好人好報 and the cheerleader bend this cast
  // only: the card keeps its own dice.
  actionSkill = bendCast(next, actionSkill, actionDefinition);
  noteCastDice(next, actionSkill, { live: forced != null && (isFusion || skillId === "basic") });
  addLog(
    next,
    `${next.player.name} 使用了【${displayNameFor(actionSkill, actionDefinition)}】！`
  );
  if (skillId !== "basic" && next.player.statuses?.empower) {
    // 果凍豆: the first real skill of the battle lands at double strength.
    delete next.player.statuses.empower;
    actionSkill = { ...actionSkill, boost: (Number(actionSkill.boost) || 1) * 2 };
    addLog(next, "果凍豆能量爆發：這招效果 ×2！");
    addComicEvent(next, "×2 強效!!");
  }

  // v1.1 戰鬥紀錄: every skill reports its real numbers (damage / healing).
  const enemyHpBefore = next.enemies.reduce((sum, e) => sum + Math.max(0, e.hp), 0);
  const hpBefore = next.player.hp;
  const logBefore = next.log.length;
  const bodyBefore = new Map(next.enemies.map(e => [e.id, e.hp + (Number(e.shield) || 0)]));
  if (canBeDodged(next, actionDefinition, actionSkill)) rollEvasion(next);
  if (actionSkill.anomaly === ANOMALIES.egg.id) {
    performEggAction(next, targetId);
  } else {
    const repeatCount = actionSkill.anomaly === ANOMALIES.doublecast.id ? 2 : 1;
    for (let cast = 0; cast < repeatCount; cast += 1) {
      // A normal meteor starts charging on the first cast. The second cast
      // must queue a second strike instead of immediately detonating it.
      if (
        cast > 0 &&
        actionDefinition.id === "meteor" &&
        next.player.statuses.meteorCharge
      ) {
        next.player.statuses.pendingstrike2 = true;
        addLog(next, "雙倍隕石已排入下一次落下。 ");
        continue;
      }
      performAction(next, actionDefinition, actionSkill, targetId);
    }
  }

  {
    const dealt = enemyHpBefore - next.enemies.reduce((sum, e) => sum + Math.max(0, e.hp), 0);
    const healed = next.player.hp - hpBefore;
    const fresh = next.log.slice(logBefore).join(" ");
    const parts = [];
    if (dealt > 0 && !/造成 \d+ 點/.test(fresh)) parts.push(`造成 ${dealt} 點傷害`);
    if (healed > 0 && !/回復 \d+/.test(fresh)) parts.push(`回復 ${healed} HP`);
    if (parts.length) addLog(next, `【${actionDefinition.name}】${parts.join("，")}。`);
    // ACH-16: one dark blow above 80.
    if (dealt > DARK_CRIT_DAMAGE && next.player.evil && next.player.classId === "priest")
      earnMedal(next, "darkPriest");
    if (isFusion && fusion.tierShield && dealt > 0) {
      next.player.shield += fusion.tierShield;
      addLog(next, `重武器當盾牌用：護盾 +${fusion.tierShield}。`);
    }
  }

  if (isFusion) {
    setFusionCooldown(
      next,
      fusion.baseId ?? fusion.id,
      Math.max(0, (fusion.cooldown ?? 3) - cooldownCut(next.player))
    );
  } else if (skillId !== "basic" && entryIndex >= 0) {
    next.player.skills[entryIndex].cooldownLeft = Math.max(
      0,
      Math.max(
        Number(actionDefinition.cooldown) || 0,
        effectiveCooldown(next.player.skills[entryIndex])
      ) - cooldownCut(next.player)
    );
  }

  const crit = Boolean(next.player.statuses?.heartCrit);
  if (!isFusion && skillId !== "basic" && entryIndex >= 0) practise(next, entryIndex, actionSkill, crit);

  if (next.player.statuses?.heartCrit) {
    delete next.player.statuses.heartCrit;
    addLog(next, "致命一擊：暴擊 ×1.5！");
    addComicEvent(next, "暴擊!!");
  }
  enemyReactions(next, bodyBefore);
  next.enemies.forEach(enemy => delete enemy.dodging);
  delete next.player.statuses.firstTurnDamage;
  delete next.player.statuses.firstTurnPoints;
  if (next.player.statuses?.clumsy > 0) {
    next.player.statuses.clumsy -= 1;
    if (next.player.statuses.clumsy <= 0) delete next.player.statuses.clumsy;
  }
  // Whole-run combat counters for the ending card (turns taken, fusions
  // cast). Kept apart from `player.runStats` (route / medals bookkeeping),
  // which the engine must never touch.
  const combatStats = next.player.combatStats ?? { turns: 0, fusions: 0 };
  next.player.combatStats = {
    turns: (Number(combatStats.turns) || 0) + 1,
    fusions: (Number(combatStats.fusions) || 0) + (isFusion ? 1 : 0),
  };

  if (actionSkill.anomaly === ANOMALIES.divine.id) {
    resolveDivineAnomaly(next);
  }

  if (aliveEnemies(next).length === 0) {
    next.phase = "won";
    addLog(next, "敵人全滅！這場機率暫時站在你這邊。");
    return next;
  }

  // A stolen 魔力護盾／鐵壁／煙霧 can bite back hard enough to end it.
  if (next.player.hp <= 0) {
    announceUndying(next);
    markPlayerDefeat(next);
    return next;
  }

  maybeScheduleEnemyCopy(next, actionDefinition, actionSkill);
  triggerBossPhases(next);

  enemyTurn(next);
  next.turn += 1;
  if (next.phase === "won") return next;
  if (aliveEnemies(next).length === 0) {
    next.phase = "won";
    addLog(next, "敵人全滅！反擊與狀態傷害也算你的戰果。");
    return next;
  }
  if (next.player.hp <= 0) {
    next.player.hp = 0;
    next.phase = "lost";
    addLog(next, "你倒下了。別西卜眼角含淚表示會替你留一份晚餐。");
  }
  return next;
}

/** Return currently unlocked fusions, including the evil Temple mutation. */
export function getAvailableFusions(player) {
  if (!player) return [];
  return FUSIONS.flatMap(definition => {
    if (definition.id === "templecross" && player.evil) {
      const hasSlash = hasUsableMaterial(player, "slash");
      const hasLockedSmite = hasMaterial(player, "smite", true);
      if (hasSlash && hasLockedSmite) {
        return [
          fusionView(definition, player, {
            id: definition.evilVariantId,
            name: definition.evilVariantName,
            description: definition.evilDescription,
            baseId: definition.id,
            evilVariant: true,
          }),
        ];
      }
    }

    if (!materialsAvailable(player, definition.materials)) return [];
    return [fusionView(definition, player)];
  });
}

/**
 * Turn a priest into the emergency dark class. Holy cards are retained but
 * marked locked; two dark cards are supplied, never exceeding four card slots.
 */
export function corruptPriest(player, rolls = []) {
  const next = clone(player);
  const rollList = Array.isArray(rolls) ? rolls : [];
  const existing = (next.skills ?? []).map(entry => ({ ...entry }));
  // Keep every carried card. When full, the UI must ask which cards to replace
  // with the emergency dark gifts rather than silently dropping learned skills.
  const preserved = existing.map(entry => ({
    ...entry,
    locked: hasHolyTag(SKILLS[entry.id]) ? true : Boolean(entry.locked),
  }));

  const darkSkills = [
    makeSkill("shadowlash", rollList[0]),
    makeSkill("siphon", rollList[1]),
  ];
  // Any class can fall at the lake now (cross-class shrine).
  next.name = `${baseTitle(next.name)}（邪惡）`;
  next.evil = true;
  next.holy = false;
  next.baseAttackBonus = Math.max(Number(next.baseAttackBonus) || 0, DARK_BONUS);
  next.attackBonus = next.baseAttackBonus;
  next.holyLocked = true;
  next.skills = preserved;
  next.pendingSkills = [];
  for (const gift of darkSkills) {
    const index = next.skills.findIndex(entry => entry.id === gift.id);
    // Already carrying this dark card (maybe Lv.3): stack, never reset it.
    if (index >= 0) next.skills[index] = stackSkill(next.skills[index], gift).skill;
    else if (next.skills.length < 4) next.skills.push(gift);
    else next.pendingSkills.push(gift);
  }
  next.statuses = {};
  next.fusionCooldowns = {};
  return next;
}

/** 聖光路線 tuning: +25% healing/shields; 15% of non-pair rolls become a pair. */
export const HOLY_RULES = Object.freeze({ healBonus: 0.25, pairChance: 0.15, pairFaceMax: 4, dualityBonus: 0.1 });

function baseTitle(name) {
  return String(name || "牧師").replace(/（(邪惡|聖光)）$/, "");
}

/** Holy-path healing and shield amounts (+25%). */
export function holyAmount(player, amount) {
  const n = Math.max(0, Number(amount) || 0);
  // 光暗雙修大主教 (ACH-17): priests heal a touch more from the start.
  const bonus =
    (player?.holy ? HOLY_RULES.healBonus : 0) +
    (player?.perks?.duality && player?.classId === "priest" ? HOLY_RULES.dualityBonus : 0);
  return bonus ? Math.round(n * (1 + bonus)) : n;
}

/**
 * The faithful choice at the lake: stay holy as 牧師（聖光）. Holy cards stay
 * usable, and 【神聖審判】 is gifted (stacked if already owned, pending when
 * all four slots are full).
 */
export function sanctifyPriest(player, roll) {
  const next = clone(player);
  next.name = `${baseTitle(next.name)}（聖光）`;
  next.holy = true;
  next.evil = false;
  next.holyLocked = false;
  next.skills = (next.skills ?? []).map(entry => ({
    ...entry,
    locked: hasHolyTag(SKILLS[entry.id]) ? false : Boolean(entry.locked),
  }));
  next.pendingSkills = [];
  const gift = makeSkill("holyjudgment", roll);
  const index = next.skills.findIndex(entry => entry.id === gift.id);
  if (index >= 0) next.skills[index] = stackSkill(next.skills[index], gift).skill;
  else if (next.skills.length < 4) next.skills.push(gift);
  else next.pendingSkills.push(gift);
  next.statuses = {};
  next.fusionCooldowns = {};
  return next;
}

/** Reset all battle-only state while retaining cards, quality, evil state, and HP maximum. */
export function resetForBattle(player) {
  const next = clone(player);
  next.hp = next.maxHp;
  next.shield = 0;
  next.statuses = {};
  next.attackBonus = Number.isFinite(next.baseAttackBonus)
    ? next.baseAttackBonus
    : next.evil
      ? DARK_BONUS
      : 0;
  next.battleAttackBonus = 0;
  next.flatAttackBonus = 0;
  next.fusionCooldowns = {};
  next.skills = (next.skills ?? []).map(entry => ({
    ...entry,
    cooldownLeft: 0,
  }));
  return next;
}

function skillFromInput(spec) {
  if (typeof spec === "string") return makeSkill(spec);
  if (Array.isArray(spec)) return makeSkill(spec[0], spec[1]);
  if (spec && typeof spec === "object") {
    const roll = spec.roll ?? spec;
    const entry = makeSkill(spec.id, roll, spec.permanentMultiplier ?? 1);
    const stacked = {};
    // Stacked copies keep every growth field (skillStacking.js GROWTH_FIELDS).
    for (const key of GROWTH_FIELDS)
      if (spec[key] != null) stacked[key] = spec[key];
    if (spec.displayName) stacked.displayName = spec.displayName;
    return withPower({ ...entry, ...stacked, locked: Boolean(spec.locked) });
  }
  throw new Error("A starting skill must be a skill id or skill entry");
}

function makeActionRoll(id, forced, fixedNormal = false) {
  const resolved =
    forced != null
      ? normaliseRoll(forced)
      : fixedNormal
        ? { ...diceResult(3, 3), anomaly: null }
        : battleRolls.roll();
  return {
    id,
    quality: resolved.quality,
    multiplier: resolved.multiplier,
    dice: [...resolved.dice],
    total: resolved.total,
    anomaly: resolved.anomaly ?? null,
    displayName: resolved.anomaly === ANOMALIES.egg.id ? "丟生雞蛋" : undefined,
    permanentMultiplier: 1,
    cooldownLeft: 0,
  };
}

export function normaliseRoll(roll) {
  if (roll && typeof roll === "object" && Array.isArray(roll.dice)) {
    return diceResult(roll.dice[0], roll.dice[1]);
  }
  if (roll === 0 || roll === 6 || roll === 12 || roll == null)
    return rollDice(roll);
  return rollDice();
}

function deriveStoredSkill(entry) {
  const resolved = normaliseRoll(entry);
  return {
    ...entry,
    ...resolved,
    displayName: displayNameFor(
      { ...entry, anomaly: resolved.anomaly },
      SKILLS[entry.id]
    ),
  };
}

function displayNameFor(skill, definition) {
  if (skill?.anomaly === ANOMALIES.egg.id) return "丟生雞蛋";
  return skill?.displayName || definition?.name || skill?.id || "技能";
}

// ---------------- v7 戰鬥系統 ----------------

function earnMedal(state, id) {
  state.medals = [...new Set([...(state.medals ?? []), id])];
}

function startingShield(player) {
  return (
    (CLASS_STATS[player.classId]?.shield ?? 0) +
    (Number(player.items?.fakePillow) > 0 ? FAKE_PILLOW_SHIELD : 0) +
    (player.holy && player.perks?.saint ? 5 : 0)
  );
}

/**
 * One cast = 1 熟練度. A mastered skill also has its harmless extras: a line in
 * the log (once per battle) and its passive, MASTERY_RULES.perBattle at most.
 */
function practise(state, index, cast, crit) {
  const player = state.player;
  const entry = player.skills[index];
  const name = SKILLS[entry.id].name;
  if (entry.masteryUnlocked) {
    if (!state.masteryQuips?.includes(entry.id)) {
      state.masteryQuips = [...(state.masteryQuips ?? []), entry.id];
      addLog(state, `✨ 熟練的【${name}】：${MASTERY_QUIPS[entry.id] ?? "熟能生巧，巧到你自己都怕。"}`);
    }
    const used = Number(state.masteryUsed) || 0;
    if (used < MASTERY_RULES.perBattle) {
      if (masteryPassive(entry.id).id === "tip") {
        if (crit || cast.quality === "strong") {
          state.masteryUsed = used + 1;
          const loot = player.pendingLoot ?? {};
          player.pendingLoot = { ...loot, flat: (Number(loot.flat) || 0) + MASTERY_RULES.tipGold };
          addLog(state, `🪙 帥氣小費：戰利品 +${MASTERY_RULES.tipGold} 金幣。`);
        }
      } else if (player.hp > 0 && player.hp < player.maxHp && Math.random() < MASTERY_RULES.healChance) {
        state.masteryUsed = used + 1;
        addLog(state, `💗 行雲流水：回復 ${healPlayer(player, MASTERY_RULES.heal)} HP。`);
      }
    }
  }
  const { skill, levels, mastered } = gainExp(entry, 1);
  player.skills[index] = skill;
  if (levels) {
    addLog(state, `📈 熟能生巧！【${name}】升到 Lv.${skill.level}。`);
    addComicEvent(state, `熟練 Lv.${skill.level}!!`);
  }
  if (mastered) {
    const passive = masteryPassive(entry.id);
    addLog(state, `✨ 【${name}】熟練被動解鎖「${passive.name}」：${passive.text}。`);
    addComicEvent(state, "✨ 熟練被動解鎖!!");
  }
}

/** Crit chance from every source: 紅心王后, 純粹冒險心, 歐非守恆. */
export function critChance(player) {
  return (
    ((Number(player?.items?.heartQueen) || 0) > 0 ? HEART_QUEEN_CRIT.chance : 0) +
    (Number(player?.statuses?.critBonus) || 0) +
    (player?.balanceLaw ? BALANCE_LAW.crit : 0)
  );
}

function isPairRoll(entry) {
  return Array.isArray(entry?.dice) && entry.dice[0] === entry.dice[1];
}

function holdsAllClasses(player) {
  return new Set((player.skills ?? []).map(s => SKILLS[s.id]?.classId)).size >= CLASSES.length;
}

function cooldownCut(player) {
  return Math.max(0, Number(player.statuses?.cooldownCut) || 0);
}

/** 治癒／護盾／增益 use at most ×1.5 of the dice, times one-shot boosts. */
function utilityMultiplier(actionSkill) {
  const m = Number(actionSkill?.multiplier);
  return Math.min(UTILITY_MULTIPLIER_CAP, Number.isFinite(m) ? m : 1) * (Number(actionSkill?.boost) || 1);
}

/** The one-shot side-quest buffs added in v7 (createCombat spends them). */
function applyEventBuffs(player, buffs, log) {
  const set = (key, value) => (player.statuses[key] = (Number(player.statuses[key]) || 0) + value);
  let points = Number(buffs.firstTurnPoints) || 0;
  if (points) log.push(`首回合點數 ${points > 0 ? "+" : ""}${points}。`);
  if (player.darkCloud) {
    points -= 1;
    log.push("🌧️ 印堂發黑：頭頂黑雲下雨，首回合點數 -1。（去黑市買張美白面膜吧）");
  }
  if (points) set("firstTurnPoints", points);
  const first = Number(buffs.firstTurnDamage) || 0;
  if (first) {
    set("firstTurnDamage", first);
    log.push(`首回合傷害 ${first > 0 ? "+" : ""}${Math.round(first * 100)}%。`);
  }
  if (buffs.cooldownCut) {
    set("cooldownCut", Number(buffs.cooldownCut));
    log.push(`冷靜推演：本場技能冷卻 -${buffs.cooldownCut} 回合。`);
  }
  if (buffs.critBonus) {
    set("critBonus", Number(buffs.critBonus));
    log.push(`純粹冒險心：本場暴擊率 +${Math.round(buffs.critBonus * 100)}%。`);
  }
  if (buffs.goodDeed) {
    player.statuses.goodDeed = true;
    log.push("好人好報：第一次擲出 3 點以下會自動 +2。");
  }
  if (buffs.croak) {
    player.statuses.croak = true;
    log.push(`🐸 咕呱狀態：首回合只能青蛙叫，但閃避率 +${CROAK_EVASION * 100}%。`);
  }
  if (buffs.healStart) {
    const healed = healPlayer(player, buffs.healStart);
    log.push(`👑 莉莉絲的遠端贊助藥水：回復 ${healed} HP。`);
  }
  if (buffs.gloom) log.push("🐱 別西卜在遠方哀怨地嘆了一口氣。（沒有任何效果）");
  // 糖分超載: a bonus that lasts several fights.
  const long = Array.isArray(player.longBuffs) ? player.longBuffs : [];
  if (long.length) {
    for (const buff of long) {
      player.battleAttackBonus += Number(buff.bonus) || 0;
      log.push(`${buff.label}：全技能傷害 +${Math.round((Number(buff.bonus) || 0) * 100)}%（還有 ${buff.battles} 場）。`);
    }
    player.longBuffs = long
      .map(buff => ({ ...buff, battles: (Number(buff.battles) || 0) - 1 }))
      .filter(buff => buff.battles > 0);
  }
  if (Number(player.items?.fakePillow) > 0) log.push(`🧣 高仿貓咪頸枕：開場護盾 +${FAKE_PILLOW_SHIELD}。`);
}

/** Everything the run's choices change about the fight with 撒旦. */
function applyFinalBattle(player, enemies, log) {
  const satan = enemies.find(enemy => enemy.final);
  if (!satan) return;
  satan.shield = (Number(satan.shield) || 0) + SATAN_RULES.openingShield;
  log.push(`💗 撒旦張開寵妻守護護盾 ${SATAN_RULES.openingShield}。`);
  if (player.honoredGuest) {
    delete player.honoredGuest;
    log.push(`🎂 尊榮貴賓祝福：回復 ${healPlayer(player, player.maxHp * 0.5)} HP。`);
  }
  if (player.secretPact) {
    delete player.secretPact;
    player.statuses.firstTurnDamage = (Number(player.statuses.firstTurnDamage) || 0) + 0.15;
    log.push("🤝 秘密同盟：士氣大振，首回合攻擊 +15%。");
  }
  if (player.satanWrath) {
    delete player.satanWrath;
    satan.attackBonus = (Number(satan.attackBonus) || 0) + 0.2;
    log.push("😡 護妻狂怒：撒旦發現馬卡龍少了三顆！攻擊 +20%。");
  }
  if (player.satanGift) {
    delete player.satanGift;
    satan.attackBonus = (Number(satan.attackBonus) || 0) - SATAN_RULES.giftAttack;
    log.push(`🍫 撒旦還在回味那顆愛心巧克力：全程手軟，攻擊 -${Math.round(SATAN_RULES.giftAttack * 100)}%。`);
  }
  if (player.balanceLaw) {
    satan.attackBonus = (Number(satan.attackBonus) || 0) - BALANCE_LAW.satanAttack;
    log.push(`☯️ 歐非守恆定律：撒旦一臉困惑，攻擊 -${Math.round(BALANCE_LAW.satanAttack * 100)}%，你的暴擊率 +${Math.round(BALANCE_LAW.crit * 100)}%。`);
  }
  if (Number(player.items?.plate) > 0)
    log.push("😈 撒旦：「……你頭上為什麼頂著一個盤子？」");
  if (Number(player.items?.royalPillow) > 0)
    log.push("🐱 別西卜抱著失而復得的頸枕在場邊幫你喊加油！（每回合回血）");
}

/** 完全體撒旦: every third round the 愛心雷射 goes off. */
function satanLaser(state, enemy) {
  if (!enemy.final || state.player.hp <= 0 || state.turn % SATAN_RULES.laserEvery !== 0) return;
  if (Number(state.player.items?.[SUNGLASSES_KEY]) > 0) {
    state.laserBlocked = true;
    addLog(state, "💘 撒旦的愛心雷射全開——抗閃光墨鏡完全擋下！");
    return;
  }
  applyPlayerDamage(state.player, SATAN_RULES.laserDamage);
  addLog(state, `💘 撒旦的愛心雷射全開！額外受到 ${SATAN_RULES.laserDamage} 點傷害。`);
}

/** SQ-14A: the returned pillow pays off in the final fight. */
function pillowCheer(state) {
  if (state.player.hp <= 0 || !(Number(state.player.items?.royalPillow) > 0)) return;
  if (!state.enemies.some(enemy => enemy.final && enemy.hp > 0)) return;
  const healed = healPlayer(state.player, PILLOW_CHEER_HEAL);
  if (healed) addLog(state, `🐱 別西卜在場邊喊加油：回復 ${healed} HP。`);
}

function announceUndying(state) {
  if (!state.player.statuses.undyingNow) return;
  delete state.player.statuses.undyingNow;
  addLog(state, "🪳 不死小強祝福：致命一擊被鎖在 1 HP！（每輪 1 次）");
  addComicEvent(state, "不死小強!!");
}

/** Only an attack that lands now can be dodged: no heals, eggs or charging. */
function canBeDodged(state, definition, actionSkill) {
  if (actionSkill.anomaly === ANOMALIES.egg.id) return false;
  if (!(Number(definition.damage) > 0) && !(Number(definition.poisonBurst) > 0)) return false;
  const charging =
    definition.id === "meteor" &&
    !state.player.statuses.meteorCharge &&
    !(actionSkill.quality === "strong" && definition.strongNoCharge);
  return !charging;
}

/** Evasive foes (九尾狐娘) and stolen 煙霧 may dodge this whole action. */
function rollEvasion(state) {
  for (const enemy of aliveEnemies(state)) {
    const smoke = enemy.statuses?.smoke;
    if (smoke && Math.random() < smoke.chance) {
      enemy.dodging = true;
      const hurt = applyPlayerDamage(state.player, smoke.counterDamage);
      addLog(state, `💨 ${enemy.name} 躲進偷學來的煙霧，還反擊你 ${hurt} 點！`);
      continue;
    }
    if (!(Number(enemy.evasion) > 0) || Math.random() >= enemy.evasion) continue;
    enemy.dodging = true;
    addLog(state, `💨 ${enemy.name} 輕輕一閃，躲開了這次攻擊！`);
  }
}

/**
 * What stolen defensive skills do once the player has acted: 魔力護盾 reflects,
 * 鐵壁 reflects one hit, 煙霧 clears. `bodyBefore` (HP + shield per enemy) says
 * who was really hit; leave it out for thrown items.
 */
function enemyReactions(state, bodyBefore = null) {
  for (const enemy of state.enemies) {
    const reflected = Number(enemy.pendingReflect) || 0;
    delete enemy.pendingReflect;
    if (reflected > 0 && enemy.hp > 0) {
      const hurt = applyPlayerDamage(state.player, reflected);
      addLog(state, `🛡️ ${enemy.name} 偷學的魔力護盾把 ${hurt} 點傷害彈回來！`);
    }
    const guard = enemy.statuses?.guard;
    if (bodyBefore && guard?.reflect > 0 && enemy.hp > 0 && enemy.hp + (Number(enemy.shield) || 0) < (bodyBefore.get(enemy.id) ?? 0)) {
      const hurt = applyPlayerDamage(state.player, guard.reflect);
      addLog(state, `🛡️ ${enemy.name} 偷學的鐵壁反傷你 ${hurt} 點！`);
      delete guard.reflect;
      if (guard.nextAttackBonus == null) delete enemy.statuses.guard;
    }
    if (bodyBefore && enemy.statuses) delete enemy.statuses.smoke;
  }
}

/** Add points to a roll, one die at a time, inside 0～6. */
function shiftDice([a, b], points) {
  const dice = [a, b];
  let left = Math.abs(points);
  const step = Math.sign(points);
  while (left > 0) {
    // Raise the lower die, lower the higher one: always possible while in range.
    const i = step > 0 ? (dice[0] <= dice[1] ? 0 : 1) : dice[0] >= dice[1] ? 0 : 1;
    if (dice[i] + step < 0 || dice[i] + step > 6) break;
    dice[i] += step;
    left -= 1;
  }
  return dice;
}

/** Same cast, new faces: a pair made this way is luck-free, so no anomaly. */
function withDice(actionSkill, dice) {
  const roll = diceResult(dice[0], dice[1]);
  const keep = actionSkill.anomaly === "doublecast" && roll.anomaly === "doublecast";
  return { ...actionSkill, ...roll, anomaly: keep || roll.anomaly === "egg" ? roll.anomaly : null, displayName: undefined };
}

/** Temporary dice changes for this cast only (never written to the card). */
function bendCast(state, actionSkill, definition) {
  const player = state.player;
  const statuses = player.statuses;
  let cast = actionSkill;
  if (statuses.oddDie != null) {
    cast = withDice(cast, [statuses.oddDie, cast.dice?.[1] ?? 0]);
    addLog(state, `🎲 撿來的奇葩骰滾出 ${statuses.oddDie} 點！這次擲骰變成 ${cast.dice.join("+")}。`);
    delete statuses.oddDie;
  }
  const points = Number(statuses.firstTurnPoints) || 0;
  if (points && Array.isArray(cast.dice)) {
    cast = withDice(cast, shiftDice(cast.dice, points));
    addLog(state, `首回合點數 ${points > 0 ? "+" : ""}${points}：這次是 ${cast.dice.join("+")}=${cast.total}。`);
  }
  if (statuses.goodDeed && cast.total <= 3) {
    delete statuses.goodDeed;
    cast = withDice(cast, shiftDice(cast.dice, 2));
    addLog(state, `🧹 好人好報：點數 +2，變成 ${cast.dice.join("+")}=${cast.total}。`);
  }
  if (
    !state.cheerUsed &&
    cast.total >= CHEER.min &&
    cast.total <= CHEER.max &&
    cheerleaderReady(player)
  ) {
    state.cheerUsed = true;
    const dice = [...cast.dice];
    const i = dice[0] + CHEER.points > 6 ? 1 : dice[1] + CHEER.points > 6 ? 0 : randomIndex(2);
    dice[i] = Math.min(6, dice[i] + CHEER.points);
    cast = withDice(cast, dice);
    const duo = (romanceOf(player).affinity.beelzebub ?? 0) >= AFFINITY_CLOSE;
    addLog(state, `📣 ${duo ? "機率女神＆別西卜雙人啦啦隊" : "機率女神啦啦隊"}：「加油加油！本女神幫你偷撥一格！」骰子 +${CHEER.points}，變成 ${cast.dice.join("+")}=${cast.total}。`);
    addComicEvent(state, duo ? "📣 雙人啦啦隊!!" : "📣 女神偷撥骰!!");
  }
  // ×1.5 pick-me-up (小沙必利), spent on a real skill.
  if (statuses.pep && definition.id !== "basic") {
    delete statuses.pep;
    cast = { ...cast, boost: (Number(cast.boost) || 1) * 1.5 };
    addLog(state, "💊 小沙必利發威：這招效果 ×1.5！");
  }
  return cast;
}

/**
 * `live`: a fresh throw this turn (普攻／融合技). `fresh`: any throw made right
 * now, 嘴遁 included — only those can bring 印堂發黑; dice printed on a skill
 * card were rolled long ago and never count.
 */
function noteCastDice(state, cast, { live = false, fresh = live } = {}) {
  const player = state.player;
  if (!Array.isArray(cast.dice)) return;
  const luck = { ...(player.extremeDice ?? {}) };
  if (cast.total === 12) {
    luck.six = true;
    earnMedal(state, "europeanSpy");
    if (!state.sixShown) {
      state.sixShown = true;
      player.europeAura = true;
      addLog(state, "✨ 雙六！全場非洲人嫉妒到把你秒殺……然後你頂著歐洲人光環復活了。");
      addComicEvent(state, "歐洲人必須死!!");
      // 小沙必利 is the goddess's thank-you for the 珍奶, never a freebie.
      if (romanceOf(player).bobaTreated) {
        player.items = { ...(player.items ?? {}), pep: (Number(player.items?.pep) || 0) + 1 };
        addLog(state, "💊 珍奶回禮：機率女神記得你請她喝過珍奶，看到雙六就偷塞給你 1 顆【小沙必利】。");
      }
    }
  }
  if (fresh && cast.total === 0) {
    luck.zero = true;
    earnMedal(state, "darkForehead");
    if (!player.darkCloud) {
      player.darkCloud = true;
      addLog(state, "🌧️ 雙零！你印堂發黑，頭頂飄來一朵只下你的雨。（黑市的美白面膜可以解咒）");
      addComicEvent(state, "印堂發黑!!");
    }
  }
  player.extremeDice = luck;
  if (luck.six && luck.zero && !player.balanceLaw) {
    player.balanceLaw = true;
    earnMedal(state, "balanceLaw");
    addLog(state, "☯️ 歐非守恆定律成立：雙六與雙零同時出現，宇宙恢復平衡。");
  }
  if (!live) {
    state.liveTotals = [];
    return;
  }
  state.liveTotals = [...(state.liveTotals ?? []), cast.total].slice(-3);
  addLog(state, `🎲 本回合擲出 ${cast.dice.join("+")}=${cast.total}（×${cast.multiplier}）。`);
  if (state.liveTotals.length === 3 && new Set(state.liveTotals).size === 1) {
    state.liveTotals = [];
    earnMedal(state, "independentDrama");
    player.shield += 15;
    addLog(state, "🎲 機率女神：「連續三次一樣？！這可是獨立事件耶！」護盾 +15。");
  }
}

/** 🐸 The frog turn: no action, but hard to hit. */
function croakTurn(state) {
  const statuses = state.player.statuses;
  delete statuses.croak;
  statuses.smoke = { chance: CROAK_EVASION, counterDamage: 0 };
  addLog(state, "🐸 你張開嘴，只叫得出「咕呱！」");
  addComicEvent(state, "咕呱!!");
  delete statuses.firstTurnPoints;
  delete statuses.firstTurnDamage;
  return endPlayerTurn(state);
}

/** 凍結: this action is lost (cooldowns still tick), then the ice breaks. */
function frozenTurn(state) {
  const statuses = state.player.statuses;
  statuses.frozen -= 1;
  if (statuses.frozen <= 0) delete statuses.frozen;
  preparePlayerTurn(state, null);
  addLog(state, "🧊 你被凍結了，這次行動只能發抖！");
  addComicEvent(state, "🧊 凍結中!!");
  return endPlayerTurn(state);
}

/** Hand over to the enemies after an action that is not a skill. */
function endPlayerTurn(state) {
  triggerBossPhases(state);
  enemyTurn(state);
  state.turn += 1;
  if (state.phase === "won") return state;
  if (aliveEnemies(state).length === 0) {
    state.phase = "won";
    addLog(state, "敵人全滅！反擊與狀態傷害也算你的戰果。");
  } else if (state.player.hp <= 0) {
    state.player.hp = 0;
    state.phase = "lost";
    addLog(state, "你倒下了。別西卜眼角含淚表示會替你留一份晚餐。");
  }
  return state;
}

/** Points 嘴遁 needs on the dice against this group, this chapter's 魔物好感度 already counted. */
export function persuadeTarget(state) {
  const living = aliveEnemies(state);
  const rank = ["boss", "elite"].find(r => living.some(enemy => enemy.rank === r)) ?? "mob";
  return PERSUADE_TARGETS[rank] - monsterTalkBonus(state.player, state.chapter);
}

/** 魔物好感度 ≥ 3: a won fight sometimes adds a small tip to its loot. */
export function monsterTip(state, rng = Math.random) {
  if (state?.phase !== "won" || monsterMood(state.player?.romance, state.chapter) !== "friendly" || rng() >= MONSTER_RULES.tipChance) return state;
  const next = clone(state);
  const loot = next.player.pendingLoot ?? {};
  next.player.pendingLoot = { ...loot, flat: (Number(loot.flat) || 0) + MONSTER_RULES.tipGold };
  return addLog(next, `👾 魔物好感度：對手起身拍拍灰塵，塞給你 ${MONSTER_RULES.tipGold} 金小費，戰利品 +${MONSTER_RULES.tipGold} 金幣。`);
}

/**
 * 戰鬥嘴遁: once per fight, two dice against persuadeTarget(). Success ends
 * the fight as a win and raises this chapter's 魔物好感度 (PERSUADE_AFFINITY);
 * failure costs the turn.
 */
export function persuade(state, roll) {
  if (!state?.player || state.phase !== "player" || state.persuadeUsed) return state;
  const next = clone(state);
  next.comicEvents = [];
  if (Number(next.player.statuses?.frozen) > 0) return frozenTurn(next);
  next.persuadeUsed = true;
  const dice = normaliseRoll(roll);
  const target = persuadeTarget(next);
  const mood = monsterTalkBonus(next.player, next.chapter);
  const satan = aliveEnemies(next).some(enemy => enemy.final);
  noteCastDice(next, { ...dice, id: "persuade" }, { fresh: true });
  addLog(next, `💬 發動嘴遁：擲出 ${dice.dice.join("+")}=${dice.total}（需要 ≥ ${target}${mood ? `，魔物好感度 ${mood > 0 ? "+" : ""}${mood} 已計入` : ""}）。`);
  if (dice.total >= target) {
    next.enemies.forEach(enemy => (enemy.hp = 0));
    next.persuaded = true;
    // The ending has no 「最後一擊」 when words did it.
    if (satan) next.player.wonByTalk = true;
    next.phase = "won";
    const gain = dice.total === 12 ? PERSUADE_AFFINITY.doubleSix : PERSUADE_AFFINITY.success;
    const { player, changes } = applyAffinity(next.player, { monsters: gain }, next.chapter);
    next.player = player;
    // At the +12 cap the real change may be smaller than the reward, or none.
    const added = changes[0]?.delta ?? 0;
    const clan = `${monsterClan(next.chapter).name}好感度`;
    const now = monsterValue(player.romance, next.chapter);
    next.persuadeNote = added ? `${clan} +${added}（目前 ${now > 0 ? "+" : ""}${now}）` : `${clan}已達上限 +${now}`;
    addComicEvent(next, added ? `💬 嘴遁成功!! 魔物好感度 +${added}` : "💬 嘴遁成功!!");
    addLog(
      next,
      satan
        ? "「你守護蜜月的樣子很帥，但逃避公文不是愛情。」撒旦愣住，默默放下了拳頭。"
        : "你用一番社畜人生大道理說得敵人淚流滿面，牠們決定回家好好吃飯。"
    );
    addLog(next, `👾 ${dice.total === 12 ? "雙六嘴遁大成功" : "嘴遁成功"}！${next.persuadeNote}`);
    return next;
  }
  // 雙零 already has its own 印堂發黑 word.
  if (!next.comicEvents.length) addComicEvent(next, "💬 嘴遁失敗!!");
  addLog(next, satan ? "撒旦：「別用嘴巴，用拳頭跟本王說話。」" : "敵人：「聽不懂，打你喔。」");
  delete next.player.statuses.firstTurnPoints;
  delete next.player.statuses.firstTurnDamage;
  return endPlayerTurn(next);
}

/** Can this bag item be used right now? One item per turn, free action. */
export function canUseBattleItem(state, key) {
  return Boolean(
    state?.phase === "player" &&
      BATTLE_ITEMS[key] &&
      Number(state.player?.items?.[key]) > 0 &&
      state.itemTurn !== state.turn
  );
}

/** Use a battle consumable (data/battleItems.js). It does not end the turn. */
export function useBattleItem(state, key, targetId, rng = Math.random) {
  if (!canUseBattleItem(state, key)) return state;
  const next = clone(state);
  next.comicEvents = [];
  next.itemTurn = next.turn;
  const item = BATTLE_ITEMS[key];
  const player = next.player;
  const left = Number(player.items[key]) - 1;
  if (left > 0) player.items[key] = left;
  else delete player.items[key];
  addLog(next, `${item.icon} 使用【${item.name}】！`);
  const target = findTarget(next, targetId);
  if (item.heal) addLog(next, `回復 ${healPlayer(player, item.heal)} HP。`);
  if (item.shield) {
    player.shield += item.shield;
    addLog(next, `護盾 +${item.shield}。`);
  }
  if (item.damage && target) {
    const [lo, hi] = Array.isArray(item.damage) ? item.damage : [item.damage, item.damage];
    const amount = lo + Math.floor(Math.max(0, Math.min(0.999999, rng())) * (hi - lo + 1));
    addLog(next, `${target.name} 受到 ${applyEnemyDamage(target, amount)} 點傷害。`);
  }
  if (item.stun && target) {
    target.statuses.stunned = Math.max(item.stun, Number(target.statuses.stunned) || 0);
    addLog(next, `${target.name} 被嚇傻，跳過 ${item.stun} 回合。`);
  }
  if (item.oddDie) {
    player.statuses.oddDie = rng() < 0.5 ? 1 : 6;
    addLog(next, "奇葩骰在口袋裡抖動……下一次行動的其中一顆骰子不是 1 就是 6。");
  }
  if (item.pep) {
    player.statuses.pep = true;
    addLog(next, "渾身發熱：下一招技能效果 ×1.5！");
  }
  enemyReactions(next);
  if (aliveEnemies(next).length === 0) {
    next.phase = "won";
    addLog(next, "敵人全滅！道具也是實力的一部分。");
  } else if (!markPlayerDefeat(next)) triggerBossPhases(next);
  announceUndying(next);
  return next;
}

/** v7 fusion numbers: class base × tier, spread over the hits. */
function fusionNumbers(definition, player) {
  const cards = (player?.skills ?? []).map(entry => ({ id: entry.id, classId: SKILLS[entry.id]?.classId }));
  const materialIds = new Set(definition.materials.flat(2));
  const used = [...new Set(cards.filter(c => materialIds.has(c.id)).map(c => c.classId))];
  // 終極融合技・3 職滿配: the bar holds skills of three or more classes.
  const ultimate = new Set(cards.map(c => c.classId).filter(Boolean)).size >= 3;
  const { multiplier, shield } = fusionTier(player?.classId, used, ultimate);
  const total = attackBase(player?.classId, player?.classId) * multiplier;
  const known = Boolean(CLASS_STATS[player?.classId]);
  return {
    tier: multiplier,
    ultimate,
    tierShield: shield,
    damage: definition.damage == null ? null : known ? total / (Number(definition.hits) || 1) : definition.damage,
    poisonBurst: definition.poisonBurst == null ? null : known ? total / 3 : definition.poisonBurst,
  };
}

function resolveFusionForUse(player, id) {
  const available = getAvailableFusions(player);
  return (
    available.find(entry => entry.id === id || entry.baseId === id) ?? null
  );
}

/**
 * How much stronger a fusion hits than its base numbers: the average growth of
 * the material cards it was built from (level stacks, goddess naps).
 * Without it a fusion stays at its Lv.1 damage while its own ingredients keep
 * growing, and the "ultimate" ends up the weakest card on the bar.
 */
export function fusionPower(player, definition) {
  const growthOf = id => {
    const entry = player?.skills?.find(e => e.id === id && !e.locked);
    if (!entry) return null;
    const def = SKILLS[id];
    const base = Number(def?.damage) || 0;
    // The dice belong to the fusion's own roll now, so only growth counts here.
    const face = Number(entry.multiplier) || 0.7;
    if (base > 0) return stackValue(entry) / (base * face);
    const level = Math.max(1, Number(entry.level) || 1);
    return 1 + 0.25 * (level - 1);
  };
  const ratios = (definition?.materials ?? [])
    .map(material => {
      const ids = Array.isArray(material) ? material.flat() : [material];
      const owned = ids.map(growthOf).filter(r => r != null);
      return owned.length ? Math.max(...owned) : null;
    })
    .filter(r => r != null && Number.isFinite(r));
  if (!ratios.length) return 1;
  const avg = ratios.reduce((a, b) => a + b, 0) / ratios.length;
  return Math.max(1, Math.round(avg * 100) / 100);
}

function fusionView(definition, player, overrides = {}) {
  const baseId = definition.id;
  const { damage, poisonBurst, tier, ultimate, tierShield } = fusionNumbers(definition, player);
  return {
    ...definition,
    ...overrides,
    ...(damage != null ? { damage } : {}),
    ...(poisonBurst != null ? { poisonBurst } : {}),
    tier,
    ultimate,
    tierShield,
    baseId,
    available: true,
    cooldownLeft: player.fusionCooldowns?.[baseId] ?? 0,
    permanentMultiplier: fusionPower(player, definition),
    materials: definition.materials.map(material =>
      Array.isArray(material) ? [...material] : material
    ),
    tags: [...definition.tags],
  };
}

function performAction(state, definition, actionSkill, targetId) {
  const id = definition.baseId ?? definition.id;
  const player = state.player;
  const qualityMultiplier = utilityMultiplier(actionSkill);
  const permanentMultiplier = actionSkill.permanentMultiplier ?? 1;
  const targets =
    definition.targeting === "all"
      ? aliveEnemies(state)
      : [findTarget(state, targetId)].filter(Boolean);

  switch (id) {
    case "slash":
    case "basic":
      if (targets[0]) {
        const guardBonus =
          id === "basic"
            ? Number(player.statuses.guard?.nextAttackBonus) || 0
            : 0;
        const amount = damageAmount(
          player,
          definition.damage + guardBonus,
          actionSkill,
          permanentMultiplier
        );
        const dealt = applyEnemyDamage(targets[0], amount);
        addLog(state, `${definition.name} 造成 ${dealt} 點傷害。`);
        if (id === "basic" && player.statuses.guard)
          delete player.statuses.guard.nextAttackBonus;
      }
      break;
    case "guard":
      player.shield += holyAmount(player, utilityAmount(definition.shield, qualityMultiplier));
      player.statuses.guard = {
        nextAttackBonus: utilityAmount(
          definition.nextAttackBonus,
          qualityMultiplier
        ),
        expiresTurn: state.turn + 1,
        reflect:
          actionSkill.quality === "strong" ? definition.strongReflect : 0,
      };
      addLog(
        state,
        `護盾 +${utilityAmount(definition.shield, qualityMultiplier)}，下一次普攻獲得加成。`
      );
      break;
    case "whirlwind": {
      const hits =
        actionSkill.quality === "strong"
          ? definition.strongHits
          : definition.hits;
      for (const enemy of targets) {
        for (let hit = 0; hit < hits; hit += 1) {
          if (enemy.hp <= 0) break;
          applyEnemyDamage(
            enemy,
            damageAmount(
              player,
              definition.damage,
              actionSkill,
              permanentMultiplier
            )
          );
        }
      }
      break;
    }
    case "resolve": {
      const lowHealth = player.hp < player.maxHp * 0.5;
      const effectMultiplier = lowHealth ? definition.lowHealthMultiplier : 1;
      player.battleAttackBonus = Math.max(
        player.battleAttackBonus || 0,
        definition.attackBonus * qualityMultiplier * effectMultiplier
      );
      addLog(
        state,
        `不屈戰意使本場攻擊力 +${Math.round(definition.attackBonus * qualityMultiplier * effectMultiplier * 100)}%。`
      );
      if (actionSkill.quality === "strong")
        healPlayer(
          player,
          utilityAmount(
            definition.strongHeal * effectMultiplier,
            qualityMultiplier
          )
        );
      break;
    }
    case "fireball":
      if (targets[0]) {
        const dealt = applyEnemyDamage(
          targets[0],
          damageAmount(
            player,
            definition.damage,
            actionSkill,
            permanentMultiplier
          )
        );
        addLog(state, `火球術造成 ${dealt} 點傷害。`);
        addBurn(
          targets[0],
          definition.burnDamage * qualityMultiplier,
          definition.burnDuration
        );
      }
      break;
    case "frost":
      for (const enemy of targets) {
        applyEnemyDamage(
          enemy,
          damageAmount(
            player,
            definition.damage,
            actionSkill,
            permanentMultiplier
          )
        );
        const chance =
          actionSkill.quality === "strong"
            ? definition.strongFreezeChance
            : definition.freezeChance;
        // An enemy that was never stunned has no `stunned` entry at all: that is 0.
        const awake = !(Number(enemy.statuses.stunned) > 0);
        if (enemy.hp > 0 && !enemy.dodging && awake && Math.random() < chance) {
          enemy.statuses.frozen = 1;
          addLog(state, `${enemy.name} 被凍結了！`);
        }
      }
      break;
    case "magicshield": {
      player.statuses.magicShield = {
        reduction:
          actionSkill.quality === "strong"
            ? definition.strongDamageReduction
            : definition.damageReduction,
        reflectRatio:
          actionSkill.quality === "strong" ? definition.strongReflectRatio : 0,
        remaining: 1,
      };
      const barrier = utilityAmount(definition.barrier, qualityMultiplier);
      player.shield += barrier;
      addLog(state, `魔力護盾：護盾 +${barrier}，並準備抵擋下一次傷害。`);
      break;
    }
    case "meteor": {
      const charged = Boolean(player.statuses.meteorCharge);
      if (
        !charged &&
        !(actionSkill.quality === "strong" && definition.strongNoCharge)
      ) {
        player.statuses.meteorCharge = {
          remaining: definition.chargeTurns,
          actionSkill: { ...actionSkill },
          permanentMultiplier,
        };
        addLog(state, "隕石正在蓄力，下一個玩家行動前自動砸下。");
        break;
      }
      delete player.statuses.meteorCharge;
      for (const enemy of targets) {
        applyEnemyDamage(
          enemy,
          damageAmount(
            player,
            definition.damage,
            actionSkill,
            permanentMultiplier
          )
        );
      }
      break;
    }
    case "smite":
      if (targets[0]) {
        const typeBonus = definition.bonusTypes?.includes(targets[0].type)
          ? 1 + definition.bonusMultiplier
          : 1;
        applyEnemyDamage(
          targets[0],
          damageAmount(
            player,
            definition.damage * typeBonus,
            actionSkill,
            permanentMultiplier
          )
        );
      }
      break;
    case "heal":
      addHealingLog(
        state,
        player,
        holyAmount(player, utilityAmount(definition.healing, qualityMultiplier)),
        "神聖治癒"
      );
      break;
    case "sanctuary":
      player.shield += holyAmount(player, utilityAmount(definition.shield, qualityMultiplier));
      if (definition.clearNegative) clearNegativeStatuses(player);
      break;
    case "judgment": {
      let total = 0;
      for (const enemy of targets) {
        total += applyEnemyDamage(
          enemy,
          damageAmount(
            player,
            definition.damage,
            actionSkill,
            permanentMultiplier
          )
        );
      }
      healPlayer(player, holyAmount(player, Math.round(total * definition.healRatio)));
      break;
    }
    case "holyjudgment":
      for (const enemy of targets)
        applyEnemyDamage(
          enemy,
          damageAmount(player, definition.damage, actionSkill, permanentMultiplier)
        );
      addHealingLog(
        state,
        player,
        holyAmount(player, utilityAmount(definition.healing, qualityMultiplier)),
        "聖光大治療"
      );
      break;
    case "backstab":
      if (targets[0]) {
        const critical = hasNegativeStatus(targets[0]);
        const amount =
          definition.damage * (critical ? definition.criticalMultiplier : 1);
        applyEnemyDamage(
          targets[0],
          damageAmount(player, amount, actionSkill, permanentMultiplier)
        );
        if (critical) addLog(state, "背刺抓到破綻，造成暴擊！");
      }
      break;
    case "poison":
      if (targets[0]) {
        applyEnemyDamage(
          targets[0],
          damageAmount(
            player,
            definition.damage,
            actionSkill,
            permanentMultiplier
          )
        );
        addPoison(
          targets[0],
          Math.max(1, Math.round(definition.poisonStacks * qualityMultiplier)),
          definition.poisonDamage * qualityMultiplier
        );
      }
      break;
    case "smoke":
      player.statuses.smoke = {
        chance:
          actionSkill.quality === "strong"
            ? definition.strongEvasion
            : definition.evasion,
        counterDamage: utilityAmount(
          definition.counterDamage,
          qualityMultiplier
        ),
      };
      addLog(state, "煙霧瀰漫；本回合敵人有機會被你的反擊嚇到。 ");
      break;
    case "clones": {
      const hits =
        actionSkill.quality === "strong"
          ? definition.strongHits
          : definition.hits;
      const hitDamage =
        actionSkill.quality === "strong"
          ? definition.strongDamage
          : definition.damage;
      for (let hit = 0; hit < hits; hit += 1) {
        const living = aliveEnemies(state);
        if (living.length === 0) break;
        const enemy = living[randomIndex(living.length)];
        applyEnemyDamage(
          enemy,
          damageAmount(player, hitDamage, actionSkill, permanentMultiplier)
        );
      }
      break;
    }
    case "shadowlash":
      if (targets[0])
        applyEnemyDamage(
          targets[0],
          damageAmount(
            player,
            definition.damage,
            actionSkill,
            permanentMultiplier
          )
        );
      player.flatAttackBonus += definition.flatAttackBonus * qualityMultiplier;
      addLog(
        state,
        `暗影鞭笞：本場攻擊力 +${Math.round(definition.flatAttackBonus * qualityMultiplier)}。`
      );
      break;
    case "siphon":
      if (targets[0]) {
        const dealt = applyEnemyDamage(
          targets[0],
          damageAmount(
            player,
            definition.damage,
            actionSkill,
            permanentMultiplier
          )
        );
        healPlayer(player, dealt);
      }
      break;
    case "flameblade":
      for (const enemy of targets) {
        applyEnemyDamage(
          enemy,
          damageAmount(
            player,
            definition.damage,
            actionSkill,
            permanentMultiplier
          )
        );
        addBurn(
          enemy,
          definition.burnDamage * qualityMultiplier,
          definition.burnDuration
        );
      }
      break;
    case "templecross": {
      const enemy = targets[0];
      if (!enemy) break;
      const dealt = applyEnemyDamage(
        enemy,
        damageAmount(
          player,
          definition.damage,
          actionSkill,
          permanentMultiplier
        )
      );
      if (definition.evilVariant) healPlayer(player, dealt);
      else player.shield += holyAmount(player, Math.round(dealt * definition.shieldRatio));
      break;
    }
    case "iaisatsujin": {
      const enemy = targets[0];
      if (!enemy) break;
      for (let hit = 0; hit < definition.hits; hit += 1) {
        if (enemy.hp <= 0) break;
        applyEnemyDamage(
          enemy,
          damageAmount(
            player,
            definition.damage,
            actionSkill,
            permanentMultiplier
          ),
          { ignoreShield: true }
        );
      }
      break;
    }
    case "chaoscannon":
      for (const enemy of targets) {
        applyEnemyDamage(
          enemy,
          damageAmount(
            player,
            definition.damage,
            actionSkill,
            permanentMultiplier
          )
        );
      }
      refreshSkillDice(player);
      addLog(state, "光與暗互相吐槽，所有技能骰子重新洗牌！");
      break;
    case "poisonelementalarray":
      for (const enemy of targets) {
        const stacks = Number(enemy.statuses.poison?.stacks) || 0;
        if (enemy.dodging) continue;
        if (stacks > 0) {
          applyEnemyDamage(
            enemy,
            damageAmount(
              player,
              stacks * definition.poisonBurst,
              actionSkill,
              permanentMultiplier
            )
          );
          delete enemy.statuses.poison;
        }
        enemy.statuses.frozen = 1;
      }
      break;
    case "shadowrequiem": {
      let killed = false;
      for (let hit = 0; hit < definition.hits; hit += 1) {
        const living = aliveEnemies(state);
        if (living.length === 0) break;
        const enemy = targetId
          ? (findTarget(state, targetId) ?? living[0])
          : living[0];
        if (!enemy) break;
        const before = enemy.hp;
        applyEnemyDamage(
          enemy,
          damageAmount(
            player,
            definition.damage,
            actionSkill,
            permanentMultiplier
          )
        );
        if (before > 0 && enemy.hp <= 0) killed = true;
      }
      if (killed)
        healPlayer(player, Math.round(player.maxHp * definition.healOnKill));
      break;
    }
    default:
      addLog(state, `【${definition.name}】的效果尚未登場。`);
  }
}

function performEggAction(state, targetId) {
  const target = findTarget(state, targetId);
  addComicEvent(state, "手滑大失敗!!");
  if (!target) return;
  if (Math.random() < ANOMALY_RULES.stunChance && target.hp > 0) {
    target.statuses.stunned = Math.max(1, Number(target.statuses.stunned) || 0);
  }
  addLog(state, "丟生雞蛋……打空了！造成 0 點傷害，只剩侮辱。");
}

function resolveDivineAnomaly(state) {
  healPlayer(state.player, state.player.maxHp * ANOMALY_RULES.maxHpHeal);
  addComicEvent(state, "神明偏愛!!");
  if (Math.random() < ANOMALY_RULES.cooldownResetChance) {
    for (const entry of state.player.skills ?? []) entry.cooldownLeft = 0;
    state.fusionCooldowns = {};
    state.player.fusionCooldowns = {};
    addComicEvent(state, "冷卻歸零!!");
  }
}

function maybeScheduleEnemyCopy(state, definition, actionSkill) {
  const living = aliveEnemies(state);
  if (actionSkill.anomaly !== "doublecast" || living.length === 0) return;
  if (Math.random() >= ANOMALY_RULES.copyChance) return;

  const enemy = living[0];
  const copiedSkill = {
    ...clone(actionSkill),
    anomaly: null,
    displayName: definition.name,
  };
  const copy = {
    id: definition.baseId ?? definition.id,
    definition: clone(definition),
    actionSkill: copiedSkill,
  };
  enemy.copy = copy;
  enemy.statuses.copy = copy;
  addLog(state, `${enemy.name} 偷學了【${definition.name}】！`);
}

/**
 * Execute a copied card with the living enemy as its caster. This deliberately
 * does not call useSkill or performAction, so copied cards cannot copy an
 * anomaly or recursively schedule another copy.
 */
function performEnemyCopy(state, enemy, copy) {
  const definition = copy?.definition;
  const actionSkill = { ...(copy?.actionSkill ?? {}), anomaly: null };
  if (!definition) return;
  const id = definition.baseId ?? definition.id;
  const qualityMultiplier = utilityMultiplier(actionSkill);
  const permanentMultiplier = Number(actionSkill.permanentMultiplier) || 1;
  const hit = (amount, options) =>
    applyCopiedDamage(
      state,
      enemy,
      damageAmount(enemy, amount, actionSkill, permanentMultiplier),
      options
    );
  const strong = actionSkill.quality === "strong";

  switch (id) {
    case "slash":
    case "basic":
      hit(definition.damage);
      break;
    case "guard":
      enemy.shield += utilityAmount(definition.shield, qualityMultiplier);
      enemy.statuses.guard = {
        nextAttackBonus: utilityAmount(
          definition.nextAttackBonus,
          qualityMultiplier
        ),
        reflect: strong ? definition.strongReflect : 0,
      };
      break;
    case "whirlwind": {
      const hits = strong ? definition.strongHits : definition.hits;
      for (let index = 0; index < hits; index += 1) hit(definition.damage);
      break;
    }
    case "resolve": {
      const lowHealth = enemy.hp < enemy.maxHp * 0.5;
      const effectMultiplier = lowHealth ? definition.lowHealthMultiplier : 1;
      enemy.attackBonus = Math.max(
        Number(enemy.attackBonus) || 0,
        definition.attackBonus * qualityMultiplier * effectMultiplier
      );
      enemy.statuses.resolve = true;
      if (strong)
        healEntity(
          enemy,
          utilityAmount(
            definition.strongHeal * effectMultiplier,
            qualityMultiplier
          )
        );
      break;
    }
    case "fireball":
      hit(definition.damage);
      addPlayerBurn(
        state.player,
        definition.burnDamage * qualityMultiplier,
        definition.burnDuration
      );
      break;
    case "frost": {
      hit(definition.damage);
      const chance = strong
        ? definition.strongFreezeChance
        : definition.freezeChance;
      if (Math.random() < chance) state.player.statuses.frozen = 1;
      break;
    }
    case "magicshield":
      enemy.statuses.magicShield = {
        reduction: strong
          ? definition.strongDamageReduction
          : definition.damageReduction,
        reflectRatio: strong ? definition.strongReflectRatio : 0,
        remaining: 1,
      };
      break;
    case "meteor":
      if (enemy.statuses.meteorCharge) {
        delete enemy.statuses.meteorCharge;
        hit(definition.damage);
      } else {
        enemy.statuses.meteorCharge = { actionSkill: { ...actionSkill } };
      }
      break;
    case "smite":
      hit(definition.damage);
      break;
    case "heal":
      healEntity(enemy, utilityAmount(definition.healing, qualityMultiplier));
      break;
    case "sanctuary":
      enemy.shield += utilityAmount(definition.shield, qualityMultiplier);
      if (definition.clearNegative) clearNegativeStatuses(enemy);
      break;
    case "judgment": {
      const dealt = hit(definition.damage);
      healEntity(enemy, Math.round(dealt * definition.healRatio));
      break;
    }
    case "backstab":
      hit(definition.damage);
      break;
    case "poison":
      hit(definition.damage);
      addPlayerPoison(
        state.player,
        Math.max(1, Math.round(definition.poisonStacks * qualityMultiplier)),
        definition.poisonDamage * qualityMultiplier
      );
      break;
    case "smoke":
      enemy.statuses.smoke = {
        chance: strong ? definition.strongEvasion : definition.evasion,
        counterDamage: utilityAmount(
          definition.counterDamage,
          qualityMultiplier
        ),
      };
      break;
    case "clones": {
      const hits = strong ? definition.strongHits : definition.hits;
      const hitDamage = strong ? definition.strongDamage : definition.damage;
      for (let index = 0; index < hits; index += 1) hit(hitDamage);
      break;
    }
    case "holyjudgment":
      hit(definition.damage);
      healEntity(enemy, utilityAmount(definition.healing, qualityMultiplier));
      break;
    case "shadowlash":
      hit(definition.damage);
      enemy.flatAttackBonus =
        (Number(enemy.flatAttackBonus) || 0) +
        definition.flatAttackBonus * qualityMultiplier;
      break;
    case "siphon": {
      const dealt = hit(definition.damage);
      healEntity(enemy, dealt);
      break;
    }
    case "flameblade":
      hit(definition.damage);
      addPlayerBurn(
        state.player,
        definition.burnDamage * qualityMultiplier,
        definition.burnDuration
      );
      break;
    case "templecross": {
      const dealt = hit(definition.damage);
      if (definition.evilVariant) healEntity(enemy, dealt);
      else enemy.shield += Math.round(dealt * definition.shieldRatio);
      break;
    }
    case "iaisatsujin":
      for (let index = 0; index < definition.hits; index += 1)
        hit(definition.damage, { ignoreShield: true });
      break;
    case "chaoscannon":
      hit(definition.damage);
      break;
    case "poisonelementalarray": {
      const stacks = Number(state.player.statuses.poison?.stacks) || 0;
      if (stacks > 0) {
        hit(stacks * definition.poisonBurst);
        delete state.player.statuses.poison;
      }
      state.player.statuses.frozen = 1;
      break;
    }
    case "shadowrequiem": {
      let killed = false;
      for (let index = 0; index < definition.hits; index += 1) {
        const before = state.player.hp;
        hit(definition.damage);
        if (before > 0 && state.player.hp <= 0) killed = true;
        if (state.player.hp <= 0) break;
      }
      if (killed)
        healEntity(enemy, Math.round(enemy.maxHp * definition.healOnKill));
      break;
    }
    default:
      break;
  }
}

function resolvePendingMeteor(state) {
  const pending = state.player.statuses.meteorCharge;
  if (!pending) return;
  delete state.player.statuses.meteorCharge;
  const strikes = state.player.statuses.pendingstrike2 ? 2 : 1;
  delete state.player.statuses.pendingstrike2;
  const actionSkill = pending.actionSkill ?? {
    ...makeActionRoll("meteor", null, true),
    permanentMultiplier: 1,
  };
  const definition = stackedDefinition(SKILLS.meteor, actionSkill);
  let total = 0;
  for (let strike = 0; strike < strikes; strike += 1) {
    for (const enemy of aliveEnemies(state)) {
      total += applyEnemyDamage(
        enemy,
        damageAmount(
          state.player,
          definition.damage,
          actionSkill,
          pending.permanentMultiplier ?? actionSkill.permanentMultiplier ?? 1
        )
      );
    }
  }
  addLog(
    state,
    `蓄力隕石落下${strikes === 2 ? "兩次" : ""}，造成 ${total} 點全體傷害。`
  );
}

function preparePlayerTurn(state, requestedSkillId) {
  const guard = state.player.statuses?.guard;
  if (
    guard &&
    (state.turn > guard.expiresTurn ||
      (state.turn === guard.expiresTurn && requestedSkillId !== "basic"))
  ) {
    delete state.player.statuses.guard;
  }
  for (const entry of state.player.skills ?? []) {
    if (entry.cooldownLeft > 0 && entry.id !== requestedSkillId) {
      entry.cooldownLeft -= 1;
    }
  }
  const current = {
    ...(state.fusionCooldowns ?? state.player.fusionCooldowns ?? {}),
  };
  for (const id of Object.keys(current)) {
    if (current[id] > 0 && id !== requestedSkillId) current[id] -= 1;
    if (current[id] <= 0) delete current[id];
  }
  state.fusionCooldowns = current;
  state.player.fusionCooldowns = { ...current };
}

function setFusionCooldown(state, id, cooldown) {
  state.fusionCooldowns[id] = cooldown;
  state.player.fusionCooldowns = { ...state.fusionCooldowns };
}

/** Bosses with a `phase2` power up once, the first time they drop low. */
function triggerBossPhases(state) {
  for (const enemy of state.enemies) {
    const phase = enemy.phase2;
    if (!phase || enemy.phase2Done || enemy.hp <= 0) continue;
    if (enemy.hp > enemy.maxHp * phase.at) continue;
    enemy.phase2Done = true;
    enemy.shield = (Number(enemy.shield) || 0) + phase.shield;
    if (phase.evasion) enemy.evasion = phase.evasion;
    enemy.flatAttackBonus = (Number(enemy.flatAttackBonus) || 0) + phase.attack;
    enemy.rageTurns = phase.turns;
    addLog(state, `${enemy.name}：「${phase.line}」`);
    addLog(state, `${enemy.name} 進入第二階段：${phase.shield ? `護盾 +${phase.shield}，` : ""}${phase.evasion ? `閃避提升至 ${Math.round(phase.evasion * 100)}%，` : ""}接下來 ${phase.turns} 回合攻擊 +${phase.attack}！`);
    if (phase.charm) {
      if (state.player.perks?.onsenRegular) addLog(state, "♨️ 溫泉常客：你早就習慣這股香味，魅惑無效！");
      else {
        state.player.statuses.clumsy = (Number(state.player.statuses.clumsy) || 0) + phase.charm;
        addLog(state, `魅惑霧氣：你有點恍神，下回合傷害 -${Math.round(CLUMSY_PENALTY * 100)}%。`);
      }
    }
    addComicEvent(state, phase.comic);
  }
}

/** One plain swing before 醋罈子 and the player's defences. */
function swingDamage(enemy) {
  let amount =
    (Number(enemy.attack) || 0) * Math.max(0, 1 + (Number(enemy.attackBonus) || 0)) +
    (Number(enemy.flatAttackBonus) || 0);
  if (enemy.statuses?.confused) amount *= 1 - CONFUSED_PENALTY;
  return amount + (Number(enemy.statuses?.guard?.nextAttackBonus) || 0);
}

/**
 * What an enemy will do on its next turn, with the same numbers enemyTurn()
 * uses: { amount, skip, label, notes }. `amount` is what it throws at you
 * before your own shields; `skip` = it will not attack.
 */
export function enemyIntent(enemy, state) {
  const st = enemy?.statuses ?? {};
  const skip = label => ({ amount: 0, skip: true, label, notes: [] });
  if (Number(st.stunned) > 0) return skip("暈眩中，跳過行動");
  if (Number(st.frozen) > 0) return skip("凍結中，跳過行動");
  if (Number(st.calm) > 0) return skip("收斂殺氣，不攻擊");
  if (st.meteorCharge) return { amount: null, skip: false, label: "偷學的隕石要落下了", notes: [] };
  const copied = enemy?.copy ?? st.copy;
  if (copied) return { amount: null, skip: false, label: `使出偷學的【${copied.definition?.name ?? "技能"}】`, notes: [] };
  const notes = [];
  const rage = Number(enemy?.romanceMultiplier) || 1;
  let amount = Math.max(0, Math.round(swingDamage(enemy) * rage));
  if (rage > 1) notes.push(`撒旦吃醋 ×${rage}`);
  if (st.confused) notes.push(`困惑 -${Math.round(CONFUSED_PENALTY * 100)}%`);
  if (st.guard?.nextAttackBonus) notes.push(`鐵壁加成 +${Math.round(st.guard.nextAttackBonus)}`);
  if (!(Number(state?.player?.items?.[SUNGLASSES_KEY]) > 0)) {
    if (enemy?.heart) {
      amount += ROMANCE_RULES.heartBlindDamage;
      notes.push(`愛心閃光 +${ROMANCE_RULES.heartBlindDamage}`);
    }
    if (enemy?.final && (Number(state?.turn) || 0) % SATAN_RULES.laserEvery === 0) {
      amount += SATAN_RULES.laserDamage;
      notes.push(`愛心雷射 +${SATAN_RULES.laserDamage}`);
    }
  }
  return { amount, skip: false, label: "", notes };
}

function enemyTurn(state) {
  addLog(state, "敵人回合開始。 ");
  tickPlayerStatuses(state);
  if (state.player.hp <= 0) {
    state.phase = "lost";
    return;
  }
  for (const enemy of state.enemies) {
    if (enemy.hp <= 0) continue;
    tickEnemyStatuses(state, enemy);
    if (enemy.hp <= 0) {
      if (markEnemyVictory(state)) break;
      continue;
    }

    if (Number(enemy.statuses.stunned) > 0) {
      enemy.statuses.stunned -= 1;
      if (enemy.statuses.stunned <= 0) delete enemy.statuses.stunned;
      addLog(state, `${enemy.name} 被暈眩，跳過這次行動。`);
      continue;
    }

    if (Number(enemy.statuses.frozen) > 0) {
      enemy.statuses.frozen -= 1;
      addLog(state, `${enemy.name} 因凍結跳過攻擊。`);
      continue;
    }

    if (Number(enemy.statuses.calm) > 0) {
      delete enemy.statuses.calm;
      addLog(state, `${enemy.name} 收斂殺氣，只是深情地看了別西卜一眼。`);
      continue;
    }

    if (enemy.statuses.meteorCharge) {
      const pending = enemy.statuses.meteorCharge;
      delete enemy.statuses.meteorCharge;
      const definition = SKILLS.meteor;
      applyCopiedDamage(
        state,
        enemy,
        damageAmount(
          enemy,
          definition.damage,
          pending.actionSkill ?? makeActionRoll("meteor", null, true),
          pending.actionSkill?.permanentMultiplier ?? 1
        )
      );
      if (state.player.hp <= 0) break;
      continue;
    }

    const copied = enemy.copy ?? enemy.statuses.copy;
    if (copied) {
      delete enemy.copy;
      delete enemy.statuses.copy;
      performEnemyCopy(state, enemy, copied);
      if (markPlayerDefeat(state)) break;
      if (markEnemyVictory(state)) break;
      continue;
    }

    const smoke = state.player.statuses.smoke;
    if (smoke && Math.random() < smoke.chance) {
      const counter = smoke.counterDamage;
      applyEnemyDamage(
        enemy,
        damageAmount(state.player, counter, {
          multiplier: 1,
          permanentMultiplier: 1,
        })
      );
      addLog(
        state,
        `${state.player.name} 閃過攻擊並反擊 ${Math.round(counter)} 點！`
      );
      if (markEnemyVictory(state)) break;
      continue;
    }

    let incoming = swingDamage(enemy);
    delete enemy.statuses.confused;
    const enemyGuard = enemy.statuses.guard;
    if (enemyGuard) {
      delete enemyGuard.nextAttackBonus;
      if (!(enemyGuard.reflect > 0)) delete enemy.statuses.guard;
    }
    const magicShield = state.player.statuses.magicShield;
    if (magicShield) {
      incoming *= 1 - magicShield.reduction;
      delete state.player.statuses.magicShield;
      if (magicShield.reflectRatio > 0) {
        applyEnemyDamage(enemy, enemy.attack * magicShield.reflectRatio);
        addLog(state, "強效魔力護盾反彈了一半傷害！");
        if (markEnemyVictory(state)) break;
      }
    }
    const rage = Number(enemy.romanceMultiplier) || 1;
    incoming *= rage;
    const shieldBefore = state.player.shield;
    const taken = applyPlayerDamage(state.player, incoming);
    const absorbed = Math.max(0, shieldBefore - state.player.shield);
    addLog(
      state,
      `${enemy.name} 攻擊！造成 ${taken} 點傷害${absorbed ? `（護盾吸收 ${absorbed}）` : ""}${rage > 1 ? `（😈 醋罈子狂暴 ×${rage}）` : ""}。`
    );
    if (enemy.heart && state.player.hp > 0) {
      if (Number(state.player.items?.[SUNGLASSES_KEY]) > 0) {
        state.laserBlocked = true;
        addLog(state, `${enemy.name} 發射愛心雷射——抗閃光墨鏡完全擋下！`);
      } else {
        applyPlayerDamage(state.player, ROMANCE_RULES.heartBlindDamage);
        addLog(state, `💖 ${enemy.name} 的愛心雷射閃瞎了你！額外受到 ${ROMANCE_RULES.heartBlindDamage} 點傷害。`);
      }
    }
    satanLaser(state, enemy);
    if (state.player.hp <= 0 && enemy.heart && !(Number(state.player.items?.[SUNGLASSES_KEY]) > 0))
      state.deathCause = "heart";
    if (enemy.rageTurns > 0) {
      enemy.rageTurns -= 1;
      if (enemy.rageTurns === 0) {
        enemy.flatAttackBonus = Math.max(0, (Number(enemy.flatAttackBonus) || 0) - (enemy.phase2?.attack ?? 0));
        addLog(state, `${enemy.name} 的鬥氣消退了。`);
      }
    }

    const guard = state.player.statuses.guard;
    if (guard?.reflect > 0) {
      applyEnemyDamage(enemy, guard.reflect);
      addLog(state, `鐵壁反傷 ${guard.reflect} 點！`);
      delete guard.reflect;
      if (markEnemyVictory(state)) break;
    }
    if (state.player.hp <= 0) break;
  }
  delete state.player.statuses.smoke;
  if (Number(state.player.statuses.invulnerable) > 0) {
    state.player.statuses.invulnerable -= 1;
    if (state.player.statuses.invulnerable <= 0) {
      delete state.player.statuses.invulnerable;
      addLog(state, "無敵護盾消散了。");
    }
  }
  if (
    state.player.statuses.guard &&
    state.player.statuses.guard.nextAttackBonus == null
  ) {
    delete state.player.statuses.guard;
  }
  strawberryCandy(state);
  pillowCheer(state);
  announceUndying(state);
  if (state.player.hp <= 0) state.phase = "lost";
}

/** 別西卜 ≥ +1: 皇家草莓糖 when HP < 30% (once per chapter). */
function strawberryCandy(state) {
  const player = state.player;
  if (player.hp <= 0 || player.hp >= player.maxHp * ROMANCE_RULES.candyThreshold) return;
  const chapter = Number(state.chapter) || 1;
  const romance = romanceOf(player);
  if (!candyReady(romance, chapter)) return;
  const before = player.hp;
  player.hp = Math.min(player.maxHp, player.hp + ROMANCE_RULES.candyHeal);
  player.romance = { ...romance, candyChapter: chapter };
  addLog(state, `🍬 別西卜從遠方丟來皇家草莓糖！回復 ${player.hp - before} HP。`);
  addComicEvent(state, "🍬 皇家草莓糖!!");
}

function markEnemyVictory(state) {
  if (aliveEnemies(state).length !== 0) return false;
  state.phase = "won";
  addLog(state, "敵人全滅！反擊與狀態傷害也算你的戰果。");
  return true;
}

function markPlayerDefeat(state) {
  if (state.player.hp > 0) return false;
  state.player.hp = 0;
  state.phase = "lost";
  addLog(state, "你倒下了。別西卜眼角含淚表示會替你留一份晚餐。");
  return true;
}

function tickEnemyStatuses(state, enemy) {
  const burn = enemy.statuses.burn;
  if (burn) {
    applyEnemyDamage(enemy, burn.damage, { ignoreShield: true });
    burn.remaining -= 1;
    addLog(state, `${enemy.name} 受到燃燒 ${burn.damage} 點。`);
    if (burn.remaining <= 0) delete enemy.statuses.burn;
  }
  const poison = enemy.statuses.poison;
  if (poison) {
    const damage = poison.stacks * poison.damage;
    applyEnemyDamage(enemy, damage, { ignoreShield: true });
    addLog(state, `${enemy.name} 受到劇毒 ${damage} 點。`);
    poison.remaining -= 1;
    if (poison.remaining <= 0) delete enemy.statuses.poison;
  }
}

function tickPlayerStatuses(state) {
  const player = state.player;
  const burn = player.statuses.burn;
  if (burn) {
    applyPlayerDamage(player, burn.damage, { ignoreShield: true });
    burn.remaining -= 1;
    addLog(state, `你受到燃燒 ${burn.damage} 點。`);
    if (burn.remaining <= 0) delete player.statuses.burn;
  }
  const poison = player.statuses.poison;
  if (poison) {
    const damage = poison.stacks * poison.damage;
    applyPlayerDamage(player, damage, { ignoreShield: true });
    poison.remaining -= 1;
    addLog(state, `你受到劇毒 ${damage} 點。`);
    if (poison.remaining <= 0) delete player.statuses.poison;
  }
}

/** Status ticks deal whole points (no 2.0999999 in the log). */
const tickDamage = value => Math.max(1, Math.round(Number(value) || 0));

function addBurn(enemy, damage, duration) {
  if (enemy.dodging) return;
  enemy.statuses.burn = { damage: tickDamage(damage), remaining: duration };
}

function addPoison(enemy, stacks, damage) {
  if (enemy.dodging) return;
  const current = enemy.statuses.poison;
  enemy.statuses.poison = {
    stacks: (current?.stacks ?? 0) + stacks,
    damage: tickDamage(damage),
    remaining: Math.max(current?.remaining ?? 0, 3),
  };
}

function addPlayerBurn(player, damage, duration) {
  player.statuses.burn = { damage: tickDamage(damage), remaining: duration };
}

function addPlayerPoison(player, stacks, damage) {
  const current = player.statuses.poison;
  player.statuses.poison = {
    stacks: (current?.stacks ?? 0) + stacks,
    damage: tickDamage(damage),
    remaining: Math.max(current?.remaining ?? 0, 3),
  };
}

function applyEnemyDamage(enemy, amount, { ignoreShield = false } = {}) {
  if (!enemy || enemy.hp <= 0 || enemy.dodging) return 0;
  let damage = Math.max(0, Math.round(Number(amount) || 0));
  // A stolen 魔力護盾 softens the next hit and may throw half of it back.
  const barrier = enemy.statuses?.magicShield;
  if (barrier && !ignoreShield && damage > 0) {
    delete enemy.statuses.magicShield;
    if (barrier.reflectRatio > 0)
      enemy.pendingReflect = (Number(enemy.pendingReflect) || 0) + damage * barrier.reflectRatio;
    damage = Math.round(damage * (1 - (Number(barrier.reduction) || 0)));
  }
  if (!ignoreShield && enemy.shield > 0) {
    const blocked = Math.min(enemy.shield, damage);
    enemy.shield -= blocked;
    damage -= blocked;
  }
  const dealt = Math.min(enemy.hp, damage);
  enemy.hp -= dealt;
  return dealt;
}

function applyPlayerDamage(player, amount, { ignoreShield = false } = {}) {
  // Invulnerability (road-event buff) blocks everything, shield-piercing too.
  if (Number(player.statuses?.invulnerable) > 0) return 0;
  let damage = Math.max(0, Math.round(Number(amount) || 0));
  if (!ignoreShield) {
    const blocked = Math.min(player.shield, damage);
    player.shield -= blocked;
    damage -= blocked;
  }
  // 滑溜皮膚 (SQ-29): every hit that lands hurts a little less.
  if (damage > 0) damage = Math.max(0, damage - (Number(player.armor) || 0));
  // 不死小強祝福 (ACH-40): the first lethal hit of the run stops at 1 HP.
  if (player.hp > 0 && damage >= player.hp && player.perks?.undying && !player.undyingUsed) {
    player.undyingUsed = true;
    if (player.statuses) player.statuses.undyingNow = true;
    damage = player.hp - 1;
  }
  player.hp = Math.max(0, player.hp - damage);
  return damage;
}

function applyCopiedDamage(
  state,
  enemy,
  amount,
  { ignoreShield = false } = {}
) {
  let incoming = Math.max(0, Number(amount) || 0);
  const magicShield = state.player.statuses.magicShield;
  if (magicShield) {
    incoming *= 1 - magicShield.reduction;
    delete state.player.statuses.magicShield;
    if (magicShield.reflectRatio > 0) {
      applyEnemyDamage(enemy, enemy.attack * magicShield.reflectRatio);
      addLog(state, "強效魔力護盾反彈了一半傷害！");
    }
  }
  const dealt = applyPlayerDamage(state.player, incoming, { ignoreShield });
  const guard = state.player.statuses.guard;
  if (guard?.reflect > 0) {
    const reflected = guard.reflect;
    applyEnemyDamage(enemy, reflected);
    delete guard.reflect;
    addLog(state, `鐵壁反傷 ${reflected} 點！`);
  }
  return dealt;
}

function damageAmount(player, base, actionSkill, permanentMultiplier = 1) {
  const multiplier = Number(actionSkill.multiplier);
  const quality =
    (Number.isFinite(multiplier) ? multiplier : 1) *
    (Number(actionSkill.boost) || 1) *
    classFactor(player.classId, SKILLS[actionSkill.id]?.classId);
  const permanent = Number(permanentMultiplier) || 1;
  const percentageBonus =
    1 +
    (Number(player.attackBonus) || 0) +
    (Number(player.battleAttackBonus) || 0);
  const flatBonus = Number(player.flatAttackBonus) || 0;
  let amount = base * quality * permanent * percentageBonus + flatBonus;
  if (player.statuses?.clumsy > 0) amount *= 1 - CLUMSY_PENALTY;
  amount *= 1 + (Number(player.statuses?.firstTurnDamage) || 0);
  if (Number(player.items?.plate) > 0) amount *= 1 + PLATE_BONUS;
  if (player.perks?.pairPower && isPairRoll(actionSkill)) amount *= 1 + PAIR_BONUS;
  // 雙面幸運硬幣 (relic): skills whose dice total is even hit 20% harder.
  if (
    (Number(player.items?.luckyCoin) || 0) > 0 &&
    actionSkill?.id && actionSkill.id !== "basic" &&
    Number.isFinite(Number(actionSkill.total)) &&
    Number(actionSkill.total) % 2 === 0
  ) {
    amount *= 1 + LUCKY_COIN_BONUS;
  }
  if (
    Number(player.items?.oddCharm) > 0 &&
    actionSkill?.id !== "basic" &&
    Number(actionSkill?.total) % 2 === 1
  )
    amount *= 1 + PARITY_BONUS;
  const crit =
    critChance(player) +
    (Number(player.items?.evenSeal) > 0 && actionSkill?.id !== "basic" && Number(actionSkill?.total) % 2 === 0
      ? PARITY_BONUS
      : 0);
  if (crit > 0 && Math.random() < crit) {
    amount *= HEART_QUEEN_CRIT.multiplier;
    if (player.statuses) player.statuses.heartCrit = true;
  }
  return Math.max(0, amount);
}

function utilityAmount(base, qualityMultiplier) {
  return Math.max(
    0,
    Math.round((Number(base) || 0) * (Number(qualityMultiplier) || 1))
  );
}

function healPlayer(player, amount) {
  const before = player.hp;
  player.hp = Math.min(
    player.maxHp,
    player.hp + Math.max(0, Math.round(Number(amount) || 0))
  );
  return player.hp - before;
}

function healEntity(entity, amount) {
  const before = entity.hp;
  entity.hp = Math.min(
    entity.maxHp,
    entity.hp + Math.max(0, Math.round(Number(amount) || 0))
  );
  return entity.hp - before;
}

function addHealingLog(state, player, amount, label) {
  const healed = healPlayer(player, amount);
  addLog(state, `${label} 回復 ${healed} 點生命。`);
  return healed;
}

function clearNegativeStatuses(player) {
  for (const key of NEGATIVE_STATUS_KEYS) delete player.statuses[key];
}

function addComicEvent(state, event) {
  if (!Array.isArray(state.comicEvents)) state.comicEvents = [];
  state.comicEvents.push(event);
}

function hasNegativeStatus(entity) {
  return NEGATIVE_STATUS_KEYS.some(key => {
    const value = entity?.statuses?.[key];
    return (
      value != null &&
      (typeof value !== "object" || value.remaining > 0 || value.stacks > 0)
    );
  });
}

function hasHolyTag(definition) {
  return Boolean(definition?.tags?.some(tag => HOLY_TAGS.has(tag)));
}

function hasUsableMaterial(player, id) {
  return hasMaterial(player, id, false);
}

function hasMaterial(player, id, includeLocked) {
  return Boolean(
    player.skills?.some(
      entry => entry.id === id && (includeLocked || !entry.locked)
    )
  );
}

function materialsAvailable(player, materials, root = true) {
  if (typeof materials === "string")
    return hasUsableMaterial(player, materials);
  if (!Array.isArray(materials)) return false;
  // Top-level materials are an AND list. Nested string arrays encode OR
  // alternatives (for example ["judgment", "siphon"]).
  if (root)
    return materials.every(material =>
      materialsAvailable(player, material, false)
    );
  if (materials.every(material => typeof material === "string")) {
    return materials.some(material => hasUsableMaterial(player, material));
  }
  return materials.every(material =>
    materialsAvailable(player, material, false)
  );
}

function aliveEnemies(state) {
  return state.enemies.filter(enemy => enemy.hp > 0);
}

function findTarget(state, targetId) {
  if (targetId != null) {
    const exact = state.enemies.find(
      enemy => enemy.id === targetId && enemy.hp > 0
    );
    if (exact) return exact;
  }
  return aliveEnemies(state)[0] ?? null;
}

function refreshSkillDice(player) {
  // 只升不降: the shuffle can improve a card's frame but never lower it, and
  // level / stacked bonus / goddess marks always survive.
  player.skills = player.skills.map(entry => ({
    ...rerollKeepingGrowth(entry, battleRolls.roll()),
    cooldownLeft: entry.cooldownLeft ?? 0,
  }));
}

function randomIndex(length) {
  return length <= 1 ? 0 : Math.floor(Math.random() * length);
}

function addLog(state, message) {
  if (!Array.isArray(state.log)) state.log = [];
  state.log.push(String(message));
  return state;
}

function clone(value) {
  return value == null ? value : JSON.parse(JSON.stringify(value));
}
