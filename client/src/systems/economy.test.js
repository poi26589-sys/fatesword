import { describe, expect, it } from "vitest";
import { BATTLE_GOLD, BATTLE_SUPPLY, MONSTER_TIP_GOLD, EXPENSE_NOTE_VALUE, NEXT_RUN_BONUS, TIMECARD_GOLD, battleGold, supplyFor } from "../data/economy.js";
import { MASTERY_RULES } from "../data/masteryQuips.js";
import { DOUBLE_EDGED, MERCHANT_ITEMS, PREMIUM_ITEMS, RELICS, SELL_OFFERS, STASH_BADGES } from "../data/merchantItems.js";
import { ROAD_EVENTS } from "../data/roadEvents.js";
import { ACHIEVEMENTS } from "./achievements.js";

const outcomes = choice => [choice.outcome, choice.check?.pass, choice.check?.fail, ...(choice.random ?? []), choice.ifItem?.yes, choice.ifItem?.no].filter(Boolean);

describe("金幣產出（半價經濟）", () => {
  it("戰鬥獎金減半；奇遇加戰照普通戰鬥給", () => {
    expect(BATTLE_GOLD).toEqual({ battle: 15, elite: 35, boss: 50 });
    expect(battleGold("event")).toBe(BATTLE_GOLD.battle);
    expect(MASTERY_RULES.tipGold).toBeLessThanOrEqual(2);
  });
  it("三選一補給：熟練度 +2、回復 10～15 HP、小金幣 5～8 金", () => {
    expect(BATTLE_SUPPLY.exp).toBe(2);
    for (const kind of ["battle", "event", "elite", "boss"]) {
      const { heal, gold } = supplyFor(kind);
      expect(heal).toBeGreaterThanOrEqual(10);
      expect(heal).toBeLessThanOrEqual(15);
      expect(gold).toBeGreaterThanOrEqual(5);
      expect(gold).toBeLessThanOrEqual(8);
    }
    expect(MONSTER_TIP_GOLD).toBe(3);
  });
  it("一場 Boss 戰買不起平均三樣商品", () => {
    const pool = [...MERCHANT_ITEMS, ...PREMIUM_ITEMS, ...RELICS];
    expect(BATTLE_GOLD.boss).toBeLessThan((3 * pool.reduce((sum, i) => sum + i.price, 0)) / pool.length);
  });
  it("事件給的金幣與選項說明、結果台詞一致，單次最多 +28", () => {
    let seen = 0;
    for (const event of ROAD_EVENTS)
      for (const choice of event.choices)
        for (const outcome of outcomes(choice)) {
          if (!outcome.gold) continue;
          seen++;
          expect(outcome.gold, event.id).toBeLessThanOrEqual(28);
          expect(choice.effect, event.id).toContain(`+${outcome.gold} 金`);
          expect(outcome.message, event.id).toMatch(new RegExp(`(?<!\\d)${outcome.gold} 金`));
        }
    expect(seen).toBeGreaterThanOrEqual(20);
  });
  it("道具、變賣與成就說明跟著數值走", () => {
    const badge = key => STASH_BADGES.find(b => b.key === key).name;
    expect(badge("expenseNote")).toContain(`${EXPENSE_NOTE_VALUE} 金`);
    expect(badge("timecard")).toContain(`+${TIMECARD_GOLD} 金`);
    expect(DOUBLE_EDGED.find(i => i.id === "timecard").effect).toContain(`+${TIMECARD_GOLD} 金`);
    for (const offer of SELL_OFFERS) expect(offer.effect).toContain(`+${offer.gold} 金`);
    const reward = id => ACHIEVEMENTS.find(a => a.id === id).reward;
    for (const [id, key] of [["unlucky", "unlucky"], ["lightbulb", "lightbulb"], ["zeroMiracle", "zero"], ["death1", "firstDeath"]])
      expect(reward(id)).toContain(`+${NEXT_RUN_BONUS[key]} `);
  });
});
