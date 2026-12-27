import { describe, expect, it } from "vitest";
import { HERO_NAME_HINT, heroNameError, nameLength } from "../data/cast.js";
import { PREMIUM_ITEMS } from "../data/merchantItems.js";
import { ROAD_EVENTS } from "../data/roadEvents.js";
import { drawShelf, emergencyShop, openShop, restockChain } from "./blackMarket.js";
import { diceResult } from "./diceEngine.js";
import { createCombat, createPlayer, encounterEnemies, makeSkill, useSkill } from "./combatEngine.js";
import { mergeRunStats, newRunStats } from "./endings.js";
import { newRomance } from "./affinity.js";
import { drawChapterEvent } from "./roadEventEngine.js";
import {
  CAMP_SLOTS,
  NODE_BAG,
  chapterNodes,
  hasBackToBack,
  minOnPath,
  startRoute,
  typeAhead,
  validLayout,
} from "./routeMap.js";
import { shrineTargetOptions } from "./shrineTargets.js";

const hero = () => ({
  ...createPlayer("swordsman", [makeSkill("slash", diceResult(3, 4)), makeSkill("guard", diceResult(3, 3))]),
  romance: newRomance(),
  eventsSeen: [],
});

describe("P0 #1 runStats 不再被戰鬥覆寫", () => {
  it("combat counts turns/fusions in combatStats and leaves runStats alone", () => {
    const runStats = { ...newRunStats(), path: ["battle", "event"], medals: 4, pairs: 2 };
    const state = createCombat({ ...hero(), runStats }, 0);
    const after = useSkill(state, "slash", state.enemies[0].id, diceResult(3, 4));
    expect(after.player.combatStats.turns).toBe(1);
    expect(after.player.runStats).toEqual(runStats);
  });

  it("mergeRunStats keeps the longest path and the highest counters of one run", () => {
    const a = { ...newRunStats(), runId: "r1", path: ["battle", "event", "camp"], medals: 5, pairs: 1 };
    const stale = { ...a, path: ["battle"], medals: 2, pairs: 3 };
    const merged = mergeRunStats(a, stale);
    expect(merged.path).toEqual(["battle", "event", "camp"]);
    expect(merged.medals).toBe(5);
    expect(merged.pairs).toBe(3);
    // A brand-new run is never mixed with the old one.
    const fresh = { ...newRunStats(), runId: "r2" };
    expect(mergeRunStats(a, fresh)).toBe(fresh);
  });
});

describe("P0 #2 吃醋連鎖防死局", () => {
  it("jealousy puts the 108 本 (not yet the sunglasses) on the open stall", () => {
    const shop = openShop(() => 0.1, {}, { romance: newRomance() });
    expect(shop.specials).not.toContain("loveBook");
    const jealous = { ...newRomance(), jealous: true };
    const restocked = restockChain(shop, jealous, {});
    expect(restocked.gifts).toEqual(shop.gifts);
    expect(restocked.specials).toEqual(["loveBook", ...shop.specials]);
    expect(restocked.specials).not.toContain("sunglasses");
  });

  it("the emergency delivery window sells only the chain items", () => {
    const shop = emergencyShop({ ...newRomance(), jealous: true }, {}, 0);
    expect(shop.emergency).toBe(true);
    expect(shop.shelf).toEqual([]);
    expect(shop.gifts).toEqual([]);
    expect(shop.specials).toEqual(["loveBook"]);
    const flash = { ...newRomance(), jealous: true, bookDelivered: true, heartMode: true };
    expect(emergencyShop(flash, {}, 0).specials).toEqual(["sunglasses"]);
  });

  it("typeAhead sees whether a black market is still reachable", () => {
    const route = startRoute(3);
    expect(typeAhead(route, "merchant")).toBe(true);
  });
});

describe("P0 #3 事件不重複", () => {
  it("no event repeats inside a run, and no herald without the book", () => {
    let player = { ...hero(), romance: { ...newRomance(), jealous: true } };
    const ids = [];
    for (let i = 0; i < 19; i++) {
      const draw = drawChapterEvent(player, 1 + (i % 3), () => 0.1);
      ids.push(draw.eventId);
      player = draw.player;
    }
    expect(ids.filter(id => id === "herald")).toHaveLength(0);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("P0 #5 / P1 #5 祭壇試煉", () => {
  it("non-priests learn priest skills without the corruption fork", () => {
    const priest = shrineTargetOptions("mage").find(t => t.id === "priest");
    expect(priest.temptation).toBe(false);
    expect(priest.win).toContain("不會黑化");
  });
  it("a priest meets the faith fork once, then it is gone", () => {
    expect(shrineTargetOptions("priest").find(t => t.id === "priest").temptation).toBe(true);
    expect(shrineTargetOptions("priest", false, true).some(t => t.temptation)).toBe(false);
    expect(shrineTargetOptions("priest", true).some(t => t.temptation)).toBe(false);
  });
});

describe("P1 #1 / #6 / P2 #6 地圖比例", () => {
  it("deals the golden ratio and every path has ≥3 battles and ≥2 events", () => {
    for (const ch of [1, 2]) {
      for (const seed of [11, 2024, 777777]) {
        const nodes = chapterNodes(ch, seed);
        expect(validLayout(nodes)).toBe(true);
        expect(minOnPath(nodes, "battle")).toBeGreaterThanOrEqual(3);
        expect(minOnPath(nodes, "event")).toBeGreaterThanOrEqual(2);
        expect(hasBackToBack(nodes)).toBe(false);
        const count = kind => nodes.filter(n => n.type === kind).length;
        expect(count("battle")).toBe(NODE_BAG.battle + 1);
        expect(count("event")).toBe(NODE_BAG.event);
        expect(count("shrine")).toBe(NODE_BAG.shrine);
        expect(count("merchant")).toBe(NODE_BAG.merchant);
        // 營火只固定在精英戰前一步與 Boss 戰前一步。
        const camps = nodes.filter(n => n.type === "camp");
        expect(camps.map(n => [n.layer, n.lane])).toEqual(CAMP_SLOTS);
        for (const camp of camps)
          for (const id of camp.links) expect(["elite", "boss"]).toContain(nodes.find(n => n.id === id).type);
        // 「決戰前營火」「最後一攤」 only near the end of a chapter.
        for (const n of nodes)
          if (/決戰前|最後一/.test(`${n.name}${n.subtitle}`)) expect(n.layer).toBeGreaterThanOrEqual(8);
      }
    }
  });
});

describe("P1 #2 平衡與金幣去化", () => {
  it("chapter 1 small fry hit softer, later chapters hit harder", () => {
        expect(encounterEnemies("slime", 3)[0].attack).toBeGreaterThan(encounterEnemies("slime", 2)[0].attack);
    expect(encounterEnemies("satanboss", 3)[0].hp).toBeGreaterThan(200);
  });
  it("high-priced 高級補給 share the shelf pool", () => {
    const stock = new Set(Array.from({ length: 300 }, () => drawShelf(Math.random, 3, {}, 9)).flat());
    for (const item of PREMIUM_ITEMS) expect(stock.has(item.id)).toBe(true);
    expect(Math.min(...PREMIUM_ITEMS.map(i => i.price))).toBeGreaterThanOrEqual(75);
  });
});

describe("P1 #11 冒險者名稱", () => {
  it("counts graphemes and shows the 3～6 hint", () => {
    expect(nameLength("🧙‍♀️🧙‍♀️🧙‍♀️")).toBe(3);
    expect(heroNameError("  ")).toBe(HERO_NAME_HINT);
    expect(HERO_NAME_HINT).toBe("請輸入 3～6 個字（可使用🎲隨機產生）");
  });
  it("at least 12 events speak the hero's name", () => {
    const named = ROAD_EVENTS.filter(e => JSON.stringify(e).includes("{hero}"));
    expect(named.length).toBeGreaterThanOrEqual(12);
  });
});

describe("P2 #2 戰鬥紀錄顯示數字", () => {
  it("logs the enemy's real damage", () => {
    const state = createCombat(hero(), 0);
    const after = useSkill(state, "slash", state.enemies[0].id, diceResult(3, 4));
    const joined = after.log.join("\n");
    expect(joined).toMatch(/攻擊！造成 \d+ 點傷害/);
  });
});
