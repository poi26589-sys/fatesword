/**
 * v7 戰鬥道具: one-shot items won in side quests, held in `player.items[key]`
 * and used from the battle bar (systems/combatEngine.js useBattleItem).
 */
const item = data => Object.freeze(data);
export const BATTLE_ITEMS = Object.freeze({
  chanceBomb: item({ key: "chanceBomb", icon: "💣", name: "不穩定機率炸彈", damage: [1, 45], effect: "對敵人造成隨機 1～45 點傷害" }),
  onsenDrink: item({ key: "onsenDrink", icon: "🍶", name: "秘湯能量飲", heal: 30, effect: "回復 30 HP" }),
  screamDuck: item({ key: "screamDuck", icon: "🐤", name: "尖叫黃色小鴨", stun: 1, effect: "嚇傻敵人，跳過 1 回合" }),
  ironEgg: item({ key: "ironEgg", icon: "🥚", name: "超硬溫泉鐵蛋", damage: 25, effect: "造成 25 點固定傷害" }),
  wildCandy: item({ key: "wildCandy", icon: "🍬", name: "野生草莓糖", heal: 15, effect: "回復 15 HP" }),
  golemCore: item({ key: "golemCore", icon: "⚙️", name: "魔像核心零件", shield: 20, effect: "獲得 20 點護盾" }),
  oddDie: item({ key: "oddDie", icon: "🎲", name: "撿來的奇葩骰", oddDie: true, effect: "下次行動一顆骰子隨機變成 1 或 6" }),
  pep: item({ key: "pep", icon: "💊", name: "小沙必利", pep: true, effect: "下一招技能效果 ×1.5" }),
});
export const BATTLE_ITEM_LIST = Object.freeze(Object.values(BATTLE_ITEMS));
