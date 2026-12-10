import { describe, expect, it } from "vitest";
import {
  addItem,
  blindBoxSkill,
  buyItem,
  canBuy,
  drawShelf,
  itemCount,
  isRelic,
  loadedDieRoll,
  priceFor,
  relicRoll,
  openShop,
  refreshShop,
  useItem,
} from "./blackMarket.js";
import { MERCHANT, MERCHANT_ITEMS, MERCHANT_ITEMS_BY_ID, STASH_BADGES } from "../data/merchantItems.js";
import { makeSkill } from "./combatEngine.js";
import { diceResult } from "./diceEngine.js";
import { fusionHintsForCandidate } from "./fusionHints.js";

const seq = (...values) => {
  let i = 0;
  return () => values[i++ % values.length];
};

describe("黑市哥布林・阿財", () => {
  it("八種商品與價格符合企劃", () => {
    const prices = Object.fromEntries(MERCHANT_ITEMS.map(i => [i.id, i.price]));
    expect(prices).toEqual({
      sleepPill: 65,
      copyScroll: 55,
      loadedDie: 45,
      blindBox: 50,
      bloodDie: 30,
      flyer: 30,
      bananaPeel: 30,
      daifuku: 20,
    });
    expect(MERCHANT.line).toContain("別跟撒旦說");
  });

  it("貨架每次 3 件道具不重複 + 第 4 格永久遺物 + 第 5 格高級補給", () => {
    for (let k = 0; k < 30; k++) {
      const shelf = drawShelf(Math.random, 3, {}, 9);
      expect(shelf).toHaveLength(5);
      expect(new Set(shelf).size).toBe(5);
      expect(shelf.slice(0, 3).some(isRelic)).toBe(false);
      expect(isRelic(shelf[3])).toBe(true);
    }
  });

  it("刷新一次 15 金，只能刷一次；金幣不足不能刷", () => {
    const shop = openShop(seq(0.1, 0.5, 0.9));
    const once = refreshShop(shop, 40, seq(0.2, 0.3, 0.4));
    expect(once.gold).toBe(25);
    expect(once.shop.refreshesLeft).toBe(0);
    expect(refreshShop(once.shop, 25).shop).toBe(once.shop);
    expect(refreshShop(shop, 10).gold).toBe(10);
  });

  it("購買扣金、售出後不能再買；金幣不足不能買", () => {
    const shop = { shelf: ["sleepPill", "daifuku", "flyer"], sold: [], refreshesLeft: 1 };
    expect(canBuy(shop, "sleepPill", 64)).toBe(false);
    const bought = buyItem(shop, "sleepPill", 100);
    expect(bought.gold).toBe(35);
    expect(bought.item).toBe(MERCHANT_ITEMS_BY_ID.sleepPill);
    expect(canBuy(bought.shop, "sleepPill", 999)).toBe(false);
    expect(buyItem(shop, "loadedDie", 999)).toBeNull(); // not on the shelf
  });

  it("持有道具計數：加入、使用後消失", () => {
    let items = addItem({}, "sleepPill");
    items = addItem(items, "sleepPill");
    expect(itemCount(items, "sleepPill")).toBe(2);
    items = useItem(useItem(items, "sleepPill"), "sleepPill");
    expect(items).toEqual({});
    expect(useItem(items, "loadedDie")).toEqual({});
  });

  it("灌鉛骰子一定是 11 或 12", () => {
    expect(loadedDieRoll(() => 0.1).total).toBe(12);
    expect(loadedDieRoll(seq(0.9, 0.2)).dice).toEqual([5, 6]);
    expect(loadedDieRoll(seq(0.9, 0.8)).dice).toEqual([6, 5]);
    for (let k = 0; k < 20; k++) expect(loadedDieRoll().total).toBeGreaterThanOrEqual(11);
  });

  it("融合盲盒給的技能能立刻解鎖融合；全解鎖時改給強效技能", () => {
    const player = {
      classId: "swordsman",
      skills: [makeSkill("slash", diceResult(3, 4))],
    };
    for (let k = 0; k < 10; k++) {
      const box = blindBoxSkill(player);
      expect(player.skills.map(s => s.id)).not.toContain(box.id);
      expect(box.fusionName).toBeTruthy();
      expect(fusionHintsForCandidate(box.id, ["slash"]).ready.length).toBeGreaterThan(0);
    }
    const none = blindBoxSkill({ classId: "swordsman", skills: [] }, () => 0.3);
    expect(none.fusionName).toBeNull();
    expect(none.roll.quality).toBe("strong");
  });
});

describe("黑市灌鉛魔骰 bloodDie", () => {
  it("可重複購買、在背包堆疊，價格落在 25～35", () => {
    const item = MERCHANT_ITEMS_BY_ID.bloodDie;
    expect(item.price).toBeGreaterThanOrEqual(25);
    expect(item.price).toBeLessThanOrEqual(35);
    expect(item.effect).toContain("10 HP");
    expect(STASH_BADGES.some(b => b.key === "bloodDie")).toBe(true);
    let shop = { shelf: ["bloodDie", "flyer", "daifuku"], sold: [], refreshesLeft: 1 };
    let gold = 100;
    let items = {};
    for (let i = 0; i < 3; i++) {
      const sale = buyItem(shop, "bloodDie", gold);
      expect(sale).not.toBeNull();
      shop = sale.shop;
      gold = sale.gold;
      items = addItem(items, sale.item.stashKey);
    }
    expect(gold).toBe(100 - 3 * item.price);
    expect(itemCount(items, "bloodDie")).toBe(3);
    expect(canBuy(shop, "bloodDie", item.price - 1)).toBe(false);
  });
});

describe("v0.5 永久遺物", () => {
  it("遺物 90 金、只能買一次；擁有後不再上架", () => {
    const shop = { shelf: ["daifuku", "flyer", "bananaPeel", "cloverBrooch"], sold: [], refreshesLeft: 1 };
    const sale = buyItem(shop, "cloverBrooch", 100);
    expect(sale.gold).toBe(10);
    const owned = addItem({}, sale.item.stashKey);
    expect(canBuy({ ...shop, sold: [] }, "cloverBrooch", 999, owned)).toBe(false);
    for (let k = 0; k < 20; k++) expect(drawShelf(Math.random, 3, owned)).not.toContain("cloverBrooch");
  });

  it("皇家 VIP 折扣卡：道具 8 折，遺物不打折", () => {
    const vip = addItem({}, "vipCard");
    expect(priceFor("sleepPill", vip)).toBe(52);
    expect(priceFor("sleepPill", {})).toBe(65);
    expect(priceFor("luckyCoin", vip)).toBe(90);
  });

  it("四葉草胸針：0 點骰面變成 1", () => {
    const clover = addItem({}, "cloverBrooch");
    expect(relicRoll(diceResult(0, 4), clover).dice).toEqual([1, 4]);
    expect(relicRoll(diceResult(0, 4), {}).dice).toEqual([0, 4]);
    const plain = diceResult(3, 4);
    expect(relicRoll(plain, clover)).toBe(plain);
  });
});
