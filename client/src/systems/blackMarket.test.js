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
  restockChain,
  canRefresh,
  useItem,
} from "./blackMarket.js";
import { MERCHANT, MERCHANT_ITEMS, MERCHANT_ITEMS_BY_ID, STASH_BADGES } from "../data/merchantItems.js";
import { createPlayer, makeSkill } from "./combatEngine.js";
import { diceResult } from "./diceEngine.js";
import { startRoute } from "./routeMap.js";
import { buildSave, parseSave } from "./saveGame.js";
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

  it("貨架每次剛好 3 樣不重複；道具、高級補給、遺物同一個商品池都抽得到", () => {
    const seen = new Set();
    for (let k = 0; k < 400; k++) {
      const shelf = drawShelf(Math.random, 3, {}, 9);
      expect(shelf).toHaveLength(3);
      expect(new Set(shelf).size).toBe(3);
      shelf.forEach(id => seen.add(id));
    }
    expect([...seen].some(isRelic)).toBe(true);
    expect(seen.size).toBe(14);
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
  it("一輪限購一次，價格落在 25～35", () => {
    const item = MERCHANT_ITEMS_BY_ID.bloodDie;
    expect(item.price).toBeGreaterThanOrEqual(25);
    expect(item.price).toBeLessThanOrEqual(35);
    expect(item.effect).toContain("10 HP");
    expect(STASH_BADGES.some(b => b.key === "bloodDie")).toBe(true);
    let shop = { shelf: ["bloodDie", "flyer", "daifuku"], sold: [], refreshesLeft: 1 };
    let gold = 100;
    let items = {};
    expect(canBuy(shop, "bloodDie", item.price - 1)).toBe(false);
    const sale = buyItem(shop, "bloodDie", gold);
    shop = sale.shop;
    gold = sale.gold;
    items = addItem(items, sale.item.stashKey);
    expect(gold).toBe(100 - item.price);
    expect(itemCount(items, "bloodDie")).toBe(1);
    expect(buyItem(shop, "bloodDie", 999)).toBeNull();
  });
});

describe("一輪限購一次", () => {
  const all = shop => [...shop.shelf, ...shop.gifts, ...shop.specials];
  it("禮物專區每次 3 樣；刷新給沒看過的貨，買過的不再出現", () => {
    for (let k = 0; k < 60; k++) {
      let shop = openShop(Math.random, {});
      expect(shop.gifts).toHaveLength(3);
      const before = [...shop.shelf];
      const bought = { [shop.shelf[0]]: true, [shop.gifts[0]]: true };
      shop = { ...shop, sold: Object.keys(bought) };
      const next = refreshShop(shop, 100, Math.random, {}, bought).shop;
      expect(next.shelf).toHaveLength(3);
      expect(next.gifts).toHaveLength(3);
      expect(next.shelf.some(id => before.includes(id))).toBe(false);
      expect([...next.shelf, ...next.gifts].some(id => bought[id])).toBe(false);
    }
  });
  it("整輪一路掃貨（含存檔重讀）：每種只買得到一次，貨不足 3 樣也正常，最後空架不能白花刷新費", () => {
    for (let run = 0; run < 20; run++) {
      let bought = {}, items = {}, last;
      const history = [];
      for (let visit = 0; visit < 14; visit++) {
        let shop = openShop(Math.random, items, { bought, darkCloud: true, chapter: 2, hpRatio: 0.3 });
        for (let round = 0; round < 2; round++) {
          for (const id of all(shop)) {
            expect(bought[id] && !shop.sold.includes(id)).toBeFalsy();
            const sale = buyItem(shop, id, 9999, items);
            if (!sale) continue;
            history.push(id);
            bought = { ...bought, [id]: true };
            if (sale.item.stashKey) items = addItem(items, sale.item.stashKey);
            shop = restockChain(JSON.parse(JSON.stringify(sale.shop)), null, items, bought);
          }
          shop = refreshShop(shop, 9999, Math.random, items, bought).shop;
        }
        last = shop;
      }
      expect(new Set(history).size).toBe(history.length);
      const end = openShop(Math.random, items, { bought });
      expect(end.shelf).toEqual([]);
      expect(end.gifts).toEqual([]);
      expect(canRefresh(end, 9999, items, bought)).toBe(false);
      expect(refreshShop(end, 100, Math.random, items, bought).gold).toBe(100);
      expect(last.shelf.length).toBeLessThanOrEqual(3);
    }
  });
  it("頂級純金灌鉛骰組：買過就離開本輪貨池，存檔重讀也記得，新的一輪才會再有", () => {
    const stalls = (bought, n = 3000) => {
      const hits = { goldenDie: 0, loadedDie: 0, size: 0 };
      for (let k = 0; k < n; k++) {
        const shelf = drawShelf(Math.random, 3, {}, 3, { bought });
        hits.size += shelf.length;
        for (const id of ["goldenDie", "loadedDie"]) if (shelf.includes(id)) hits[id]++;
      }
      return { goldenDie: hits.goldenDie / n, loadedDie: hits.loadedDie / n, full: hits.size === n * 3 };
    };
    const player = { ...createPlayer("swordsman", []), bought: { goldenDie: true } };
    const save = parseSave(JSON.stringify(buildSave({ player, route: startRoute(1), completed: true, gold: 0 })));
    expect(save.player.bought).toEqual({ goldenDie: true });
    const after = stalls(save.player.bought);
    expect(after.goldenDie).toBe(0);
    expect(after.full).toBe(true);
    // 普通版 is a separate good: same even odds, untouched by the gold set.
    const fresh = stalls(createPlayer("swordsman", []).bought);
    expect(fresh.goldenDie).toBeGreaterThan(0.1);
    expect(Math.abs(fresh.loadedDie - fresh.goldenDie)).toBeLessThan(0.05);
    expect(Math.abs(after.loadedDie - fresh.loadedDie)).toBeLessThan(0.05);
    expect(stalls({ loadedDie: true }).goldenDie).toBeGreaterThan(0.1);
  });
  it("舊存檔貨架上已買過的商品，讀檔後標成 SOLD", () => {
    const old = { shelf: ["bloodDie", "flyer", "daifuku", "luckyCoin", "whetstone"], sold: [], refreshesLeft: 1, gifts: ["macaron"], specials: [] };
    const shop = restockChain(old, null, {}, { bloodDie: true, macaron: true });
    expect(shop.sold).toEqual(["bloodDie", "macaron"]);
    expect(canBuy(shop, "bloodDie", 999)).toBe(false);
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
