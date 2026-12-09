import { CLASSES, CLASSES_BY_ID, FUSIONS, SKILLS } from "../data/skills.js";
import { ANOMALY_RULES, ANOMALIES } from "../data/anomalies.js";
import { diceResult, rollDice } from "./diceEngine.js";
import {
  GROWTH_FIELDS,
  effectiveCooldown,
  rerollKeepingGrowth,
  stackSkill,
  stackValue,
  stackedDefinition,
  withPower,
  faceFromRoll,
} from "./skillStacking.js";
import {
  ROMANCE_RULES,
  SUNGLASSES_KEY,
  candyReady,
  enemyDamageMultiplier,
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
 * Regular foes scale with the chapter; elites and bosses have fixed stats.
 */
const FOES = {
  goblin: { name: "迷路哥布林", hp: 42, attack: 6, type: "beast" },
  slime: { name: "機率史萊姆", hp: 34, attack: 5, type: "slime" },
  wolf: { name: "暗影魔狼", hp: 38, attack: 6, type: "beast" },
  skeleton: { name: "社恐骷髏兵", hp: 48, attack: 7, type: "undead" },
  wraith: { name: "冷笑怨靈", hp: 52, attack: 7, type: "undead" },
  cultist: { name: "機率邪教徒", hp: 46, attack: 7, type: "human" },
  imp: { name: "失戀小惡魔", hp: 40, attack: 7, type: "demon" },
  // v1.0 第二章 古代遺蹟溫泉鄉 (monsters-ch2-sheet)
  duckslime: { name: "泡泡鴨鴨史萊姆", hp: 36, attack: 5, type: "slime" },
  monkey: { name: "溫泉饅頭猴", hp: 38, attack: 6, type: "beast" },
  toad: { name: "石蛙地藏", hp: 50, attack: 5, type: "beast" },
  eggslime: { name: "溫泉蛋火球", hp: 34, attack: 7, type: "slime" },
  oni: { name: "搓澡赤鬼", hp: 48, attack: 7, type: "demon" },
  deer: { name: "竹筒水鹿", hp: 42, attack: 6, type: "beast" },
  // v1.0 第三章 魔王城甜蜜寢宮 (monsters-ch3-sheet)
  maid: { name: "骷髏女僕長", hp: 40, attack: 6, type: "undead" },
  letterbat: { name: "情書蝙蝠", hp: 30, attack: 6, type: "beast" },
  cake: { name: "婚禮蛋糕寶箱怪", hp: 52, attack: 7, type: "demon" },
  pillowghost: { name: "抱枕幽靈", hp: 44, attack: 6, type: "undead" },
  secretary: { name: "魔王秘書官", hp: 46, attack: 7, type: "demon" },
};
const foe = (kind, id, name) => ({ id, ...FOES[kind], ...(name ? { name } : {}) });
/**
 * Boss second phase: the first time HP drops to `at` × max, the boss gains
 * a shield and +attack for a few of its turns (anti one-shot drama).
 */
export const CHICKEN_PHASE2 = Object.freeze({
  at: 0.5,
  shield: 25,
  attack: 3,
  turns: 2,
  line: "咕咕噠！熱身結束——燃燒吧，必勝雞冠鬥氣！",
  comic: "必勝雞冠鬥氣!!",
});

export const ENCOUNTERS = Object.freeze({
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
  gargoyle: [{ id: "gargoyle", name: "石像鬼攝影師", hp: 88, attack: 9, type: "demon", rank: "elite" }],
  wraithlord: [{ id: "wraithlord", name: "怨靈抗議團長", hp: 82, attack: 10, type: "undead", rank: "elite" }],
  chickenboss: [
    {
      id: "chickenboss",
      name: "空手道公雞宗師",
      hp: 135,
      attack: 10,
      type: "beast",
      rank: "boss",
      phase2: CHICKEN_PHASE2,
    },
  ],
  wolfking: [{ id: "wolfking", name: "溫泉守護魔狼王", hp: 120, attack: 11, type: "beast", rank: "elite" }],
  onsenboss: [
    { id: "onsenboss", name: "怨靈老闆娘", hp: 145, attack: 12, type: "undead", rank: "boss" },
  ],
  elite: [{ id: "elite", name: "王城守門精英", hp: 135, attack: 12, type: "demon", rank: "elite" }],
  // ---- v1.0 第二章 ----
  duckslime: [foe("duckslime", "duckslime")],
  ducks: [foe("duckslime", "duckslime-a", "鴨鴨史萊姆甲"), foe("duckslime", "duckslime-b", "鴨鴨史萊姆乙")],
  monkey: [foe("monkey", "monkey")],
  monkeys: [foe("monkey", "monkey-a", "饅頭猴哥哥"), foe("monkey", "monkey-b", "饅頭猴弟弟")],
  toad: [foe("toad", "toad")],
  eggslime: [foe("eggslime", "eggslime")],
  oni: [foe("oni", "oni")],
  deer: [foe("deer", "deer")],
  tanuki: [{ id: "tanuki", name: "偷拍狸貓狗仔", hp: 112, attack: 11, type: "beast", rank: "elite" }],
  duckking: [{ id: "duckking", name: "鴨鴨國王浴車", hp: 125, attack: 10, type: "slime", rank: "elite" }],
  foxboss: [
    { id: "foxboss", name: "溫泉鄉大女將・九尾狐娘", hp: 150, attack: 12, type: "demon", rank: "boss" },
  ],
  // ---- v1.0 第三章 ----
  maidbat: [foe("maid", "maid"), foe("letterbat", "letterbat")],
  cakemimic: [foe("cake", "cakemimic")],
  pillowghost: [foe("pillowghost", "pillowghost")],
  secretary: [foe("secretary", "secretary")],
  cerberus: [{ id: "cerberus", name: "三頭戀愛犬", hp: 140, attack: 12, type: "beast", rank: "elite" }],
  heartknight: [{ id: "heartknight", name: "愛心重裝騎士", hp: 150, attack: 11, type: "demon", rank: "elite" }],
  general: [{ id: "general", name: "烈焰魔將", hp: 150, attack: 13, type: "demon", rank: "elite" }],
  satanboss: [
    {
      id: "satanboss",
      name: "戀愛腦完全體・猛男大魔王撒旦",
      hp: 200,
      attack: 14,
      type: "demon",
      rank: "boss",
      final: true,
    },
  ],
  // 莉莉絲 ≤ -2: 皇家討債刺客 replaces one fight per chapter.
  debtcollector: [{ id: "debtcollector", name: "皇家討債刺客", hp: 60, attack: 9, type: "human", rank: "elite" }],
  kingguard: [
    { id: "kingguard", name: "魔王城最後守衛", hp: 180, attack: 13, type: "undead", rank: "boss" },
  ],
});
/**
 * v1.1 balance. Regular foes: [hp multiplier, attack multiplier, attack bonus]
 * (第一章小怪傷害 −22%; 第二、三章更硬更痛). Elites/bosses: [hp, attack bonus].
 */
export const CHAPTER_SCALE = Object.freeze({ 1: [1, 0.78, 0], 2: [1.6, 1, 3], 3: [1.95, 1, 4] });
export const RANKED_SCALE = Object.freeze({ 1: [1, 0], 2: [1.15, 1], 3: [1.25, 2] });

/** Enemies for a route encounter key in a given chapter. */
export function encounterEnemies(key, chapter = 1) {
  const list = ENCOUNTERS[key] ?? ENCOUNTERS.goblin;
  const [hpScale, attackScale, attackBonus] = CHAPTER_SCALE[chapter] ?? CHAPTER_SCALE[1];
  const [rankHp, rankAttack] = RANKED_SCALE[chapter] ?? RANKED_SCALE[1];
  return list.map(enemy =>
    enemy.rank
      ? { ...enemy, hp: Math.round(enemy.hp * rankHp), attack: enemy.attack + rankAttack }
      : {
          ...enemy,
          hp: Math.round(enemy.hp * hpScale),
          attack: Math.max(1, Math.round(enemy.attack * attackScale)) + attackBonus,
        }
  );
}

const HOLY_TAGS = new Set(["神聖", "holy"]);
/** Road-event modifiers: first-turn clumsiness and the 紅心王后護身符 crit. */
export const CLUMSY_PENALTY = 0.15;
export const HEART_QUEEN_CRIT = Object.freeze({ chance: 0.2, multiplier: 1.5 });
/** 雙面幸運硬幣 relic: even dice totals deal +20%. */
export const LUCKY_COIN_BONUS = 0.2;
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
export function createCombat(player, nodeIndex = 0, { chapter = 1, label } = {}) {
  const battlePlayer = clone(player ?? createPlayer("swordsman"));
  battlePlayer.maxHp = Number.isFinite(battlePlayer.maxHp)
    ? battlePlayer.maxHp
    : 1;
  battlePlayer.hp = Math.max(
    0,
    Math.min(battlePlayer.maxHp, battlePlayer.hp ?? battlePlayer.maxHp)
  );
  battlePlayer.shield = 0;
  battlePlayer.statuses = {};
  battlePlayer.attackBonus = Number.isFinite(battlePlayer.baseAttackBonus)
    ? battlePlayer.baseAttackBonus
    : battlePlayer.evil
      ? 0.3
      : 0;
  battlePlayer.battleAttackBonus = 0;
  battlePlayer.flatAttackBonus = 0;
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

  const byKey = typeof nodeIndex === "string";
  const safeNode = byKey
    ? 0
    : Math.max(
        0,
        Math.min(ENEMY_NODES.length - 1, Math.floor(Number(nodeIndex) || 0))
      );
  const roster = byKey ? encounterEnemies(nodeIndex, chapter) : ENEMY_NODES[safeNode];
  const enemies = roster.map(enemy => ({
    ...enemy,
    maxHp: enemy.hp,
    shield: 0,
    statuses: {},
  }));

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

  return {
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
  };
}

/**
 * Execute one player action and, if it succeeds and enemies remain, immediately
 * run the complete enemy phase. The input object is never mutated.
 */
export function useSkill(state, skillId, targetId, forced) {
  if (!state || !state.player || state.phase !== "player") return state;
  const next = clone(state);
  next.comicEvents = [];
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

  const actionDefinition = isFusion
    ? { ...fusion, baseId: fusion.baseId ?? fusion.id }
    : stackedDefinition(baseDefinition, actionSkill);
  addLog(
    next,
    `${next.player.name} 使用了【${displayNameFor(actionSkill, actionDefinition)}】！`
  );
  if (skillId !== "basic" && next.player.statuses?.empower) {
    // 果凍豆: the first real skill of the battle lands at double strength.
    delete next.player.statuses.empower;
    actionSkill = { ...actionSkill, multiplier: (Number(actionSkill.multiplier) || 1) * 2 };
    addLog(next, "果凍豆能量爆發：這招效果 ×2！");
    addComicEvent(next, "×2 強效!!");
  }

  // v1.1 戰鬥紀錄: every skill reports its real numbers (damage / healing).
  const enemyHpBefore = next.enemies.reduce((sum, e) => sum + Math.max(0, e.hp), 0);
  const hpBefore = next.player.hp;
  const logBefore = next.log.length;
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
    if (dealt > 0 && !/造成 d+ 點/.test(fresh)) parts.push(`造成 ${dealt} 點傷害`);
    if (healed > 0 && !/回復 d+/.test(fresh)) parts.push(`回復 ${healed} HP`);
    if (parts.length) addLog(next, `【${actionDefinition.name}】${parts.join("，")}。`);
  }

  if (isFusion) {
    setFusionCooldown(next, fusion.baseId ?? fusion.id, fusion.cooldown ?? 3);
  } else if (skillId !== "basic" && entryIndex >= 0) {
    next.player.skills[entryIndex].cooldownLeft = Math.max(
      Number(actionDefinition.cooldown) || 0,
      effectiveCooldown(next.player.skills[entryIndex])
    );
  }

  if (next.player.statuses?.heartCrit) {
    delete next.player.statuses.heartCrit;
    addLog(next, "紅心王后護身符閃耀：暴擊 ×1.5！");
    addComicEvent(next, "紅心暴擊!!");
  }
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
  next.baseAttackBonus = Math.max(Number(next.baseAttackBonus) || 0, 0.3);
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
export const HOLY_RULES = Object.freeze({ healBonus: 0.25, pairChance: 0.15 });

function baseTitle(name) {
  return String(name || "牧師").replace(/（(邪惡|聖光)）$/, "");
}

/** Holy-path healing and shield amounts (+25%). */
export function holyAmount(player, amount) {
  const n = Math.max(0, Number(amount) || 0);
  return player?.holy ? Math.round(n * (1 + HOLY_RULES.healBonus)) : n;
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
      ? 0.3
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
        : rollDice();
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

function resolveFusionForUse(player, id) {
  const available = getAvailableFusions(player);
  return (
    available.find(entry => entry.id === id || entry.baseId === id) ?? null
  );
}

/**
 * How much stronger a fusion hits than its base numbers: the average growth of
 * the material cards it was built from (level stacks, goddess naps, quality).
 * Without it a fusion stays at its Lv.1 damage while its own ingredients keep
 * growing, and the "ultimate" ends up the weakest card on the bar.
 */
export function fusionPower(player, definition) {
  const growthOf = id => {
    const entry = player?.skills?.find(e => e.id === id && !e.locked);
    if (!entry) return null;
    const def = SKILLS[id];
    const base = Number(def?.damage) || 0;
    if (base > 0) return stackValue(entry) / base;
    const level = Math.max(1, Number(entry.level) || 1);
    return (Number(entry.multiplier) || 1) * (1 + 0.25 * (level - 1));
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
  return {
    ...definition,
    ...overrides,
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
  const qualityMultiplier = actionSkill.multiplier ?? 1;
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
        if (Math.random() < chance && Number(enemy.statuses.stunned) <= 0) {
          enemy.statuses.frozen = 1;
          addLog(state, `${enemy.name} 被凍結了！`);
        }
      }
      break;
    case "magicshield":
      player.statuses.magicShield = {
        reduction:
          actionSkill.quality === "strong"
            ? definition.strongDamageReduction
            : definition.damageReduction,
        reflectRatio:
          actionSkill.quality === "strong" ? definition.strongReflectRatio : 0,
        remaining: 1,
      };
      addLog(state, `魔力護盾準備抵擋下一次傷害。`);
      break;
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
        `暗影鞭笞留下永久 +${Math.round(definition.flatAttackBonus * qualityMultiplier)} 攻擊力。 `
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
  const dealt = applyEnemyDamage(target, 1, { ignoreShield: true });
  if (Math.random() < ANOMALY_RULES.stunChance && target.hp > 0) {
    target.statuses.stunned = Math.max(1, Number(target.statuses.stunned) || 0);
  }
  addLog(state, `丟生雞蛋造成 ${dealt} 點侮辱傷害。`);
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
  const qualityMultiplier = Number(actionSkill.multiplier) || 1;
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
    enemy.flatAttackBonus = (Number(enemy.flatAttackBonus) || 0) + phase.attack;
    enemy.rageTurns = phase.turns;
    addLog(state, `${enemy.name}：「${phase.line}」`);
    addLog(state, `${enemy.name} 進入第二階段：護盾 +${phase.shield}，接下來 ${phase.turns} 回合攻擊 +${phase.attack}！`);
    addComicEvent(state, phase.comic);
  }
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

    let incoming =
      enemy.attack * (1 + (Number(enemy.attackBonus) || 0)) +
      (Number(enemy.flatAttackBonus) || 0);
    const enemyGuard = enemy.statuses.guard;
    if (enemyGuard?.nextAttackBonus) {
      incoming += enemyGuard.nextAttackBonus;
      delete enemyGuard.nextAttackBonus;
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
        addLog(state, `${enemy.name} 發射愛心雷射——抗閃光墨鏡完全擋下！`);
      } else {
        applyPlayerDamage(state.player, ROMANCE_RULES.heartBlindDamage);
        addLog(state, `💖 ${enemy.name} 的愛心雷射閃瞎了你！額外受到 ${ROMANCE_RULES.heartBlindDamage} 點傷害。`);
      }
    }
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
  enemy.statuses.burn = { damage: tickDamage(damage), remaining: duration };
}

function addPoison(enemy, stacks, damage) {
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
  if (!enemy || enemy.hp <= 0) return 0;
  let damage = Math.max(0, Math.round(Number(amount) || 0));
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
  const quality = Number(actionSkill.multiplier) || 1;
  const permanent = Number(permanentMultiplier) || 1;
  const percentageBonus =
    1 +
    (Number(player.attackBonus) || 0) +
    (Number(player.battleAttackBonus) || 0);
  const flatBonus = Number(player.flatAttackBonus) || 0;
  let amount = base * quality * permanent * percentageBonus + flatBonus;
  if (player.statuses?.clumsy > 0) amount *= 1 - CLUMSY_PENALTY;
  // 雙面幸運硬幣 (relic): skills whose dice total is even hit 20% harder.
  if (
    (Number(player.items?.luckyCoin) || 0) > 0 &&
    actionSkill?.id && actionSkill.id !== "basic" &&
    Number.isFinite(Number(actionSkill.total)) &&
    Number(actionSkill.total) % 2 === 0
  ) {
    amount *= 1 + LUCKY_COIN_BONUS;
  }
  if ((Number(player.items?.heartQueen) || 0) > 0 && Math.random() < HEART_QUEEN_CRIT.chance) {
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
    ...rerollKeepingGrowth(entry, rollDice()),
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
