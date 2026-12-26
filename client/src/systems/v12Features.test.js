import { describe, expect, it } from "vitest";
import { ACHIEVEMENTS_BY_ID, readAchievements, unlockAchievements } from "./achievements.js";
import { drawShelf, priceFor } from "./blackMarket.js";
import { diceResult } from "./diceEngine.js";
import { createCombat, createPlayer, makeSkill, useSkill } from "./combatEngine.js";
import { newRomance } from "./affinity.js";
import { newRunStats } from "./endings.js";
import { startRoute } from "./routeMap.js";
import {
  FREE_SLOTS,
  MAX_SLOTS,
  SLOT_PRICES,
  nextSlotPrice,
  readSlot,
  slotSummary,
  unlockNextSlot,
  unlockedSlots,
  usedSlots,
  writeSlot,
} from "./saveSlots.js";
import { needsEnemyTarget, resolveSkillTarget } from "./targeting.js";

function memoryStorage() {
  const data = new Map();
  return {
    getItem: k => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: k => data.delete(k),
  };
}

function run(heroName, classId, gold, seed) {
  const player = {
    ...createPlayer(classId, [makeSkill(classId === "mage" ? "fireball" : "slash", diceResult(3, 4))]),
    heroName,
    romance: { ...newRomance(), affinity: { lilith: 2, beelzebub: 0, satan: -1 } },
    eventsSeen: ["vending"],
    runStats: newRunStats(),
    items: { loadedDie: 1 },
  };
  return { player, route: startRoute(1, seed), completed: true, combat: null, gold, eventId: null };
}

describe("9 格存檔庫", () => {
  it("starts with 3 free slots; 4～9 are locked", () => {
    const store = memoryStorage();
    expect(FREE_SLOTS).toBe(3);
    expect(unlockedSlots(store)).toBe(3);
    expect(writeSlot(3, run("加班小可憐", "swordsman", 10, 42), store)).toBe(true);
    expect(writeSlot(4, run("加班小可憐", "swordsman", 10, 42), store)).toBe(false);
    expect(readSlot(4, store)).toBeNull();
  });

  it("gold buys slots 4～9 at 40/50/60/70/80/90 and stops at 9", () => {
    const store = memoryStorage();
    expect(Object.values(SLOT_PRICES)).toEqual([40, 50, 60, 70, 80, 90]);
    expect(unlockNextSlot({ gold: 39 }, store)).toBeNull();
    let gold = 400;
    const paid = [];
    for (let n = 4; n <= MAX_SLOTS; n++) {
      const res = unlockNextSlot({ gold }, store);
      paid.push(gold - res.gold);
      gold = res.gold;
      expect(res.unlocked).toBe(n);
      expect(res.complete).toBe(n === 9);
    }
    expect(paid).toEqual([40, 50, 60, 70, 80, 90]);
    expect(gold).toBe(10);
    expect(nextSlotPrice(unlockedSlots(store))).toBeNull();
    expect(unlockNextSlot({ gold: 999 }, store)).toBeNull();
  });

  it("all 9 open → 【存檔大戶】 can be awarded (31 medals)", () => {
    const store = memoryStorage();
    let res;
    while ((res = unlockNextSlot({ free: true }, store))) if (res.complete) break;
    expect(res.complete).toBe(true);
    expect(ACHIEVEMENTS_BY_ID.saveTycoon.title).toBe("存檔大戶");
    unlockAchievements(["saveTycoon"], store);
    expect(readAchievements(store)).toContain("saveTycoon");
  });

  it("slots keep separate runs (seed, affinity, items, gold, hero)", () => {
    const store = memoryStorage();
    writeSlot(1, run("加班小可憐", "swordsman", 120, 1111), store);
    writeSlot(2, run("月底吃土人", "mage", 7, 2222), store);
    const a = readSlot(1, store);
    const b = readSlot(2, store);
    expect(a.route.seed).toBe(1111);
    expect(b.route.seed).toBe(2222);
    expect(a.gold).toBe(120);
    expect(b.player.classId).toBe("mage");
    expect(a.player.romance.affinity.lilith).toBe(2);
    expect(a.player.items.loadedDie).toBe(1);
    expect(usedSlots(store)).toBe(2);
    // Overwrite slot 1: slot 2 untouched.
    writeSlot(1, run("背鍋專業戶", "swordsman", 5, 3333), store);
    expect(readSlot(1, store).route.seed).toBe(3333);
    expect(readSlot(2, store).route.seed).toBe(2222);
    const card = slotSummary(readSlot(2, store));
    expect(card.hero).toBe("月底吃土人");
    expect(card.className).toBe("法師");
    expect(card.progress).toContain("第 1 章");
    expect(card.gold).toBe(7);
    expect(card.savedAt).toBeGreaterThan(0);
  });

  it("阿財's 🔮 空間記憶水晶 costs the next slot's price and leaves when all 9 are open", () => {
    expect(priceFor("memoryCrystal", {}, 0, 3)).toBe(40);
    expect(priceFor("memoryCrystal", {}, 0, 8)).toBe(90);
    expect(priceFor("memoryCrystal", { vipCard: 1 }, 0, 5)).toBe(60);
    const stock = slots => new Set(Array.from({ length: 200 }, () => drawShelf(Math.random, 3, {}, slots)).flat());
    expect(stock(4).has("memoryCrystal")).toBe(true);
    expect(stock(9).has("memoryCrystal")).toBe(false);
  });
});

describe("單體技能智慧目標", () => {
  const solo = () => createCombat(createPlayer("swordsman", [makeSkill("slash", diceResult(3, 4))]), 0);

  it("one enemy left → lock it and cast at once", () => {
    const state = solo();
    expect(state.enemies.filter(e => e.hp > 0)).toHaveLength(1);
    const r = resolveSkillTarget(state, "slash");
    expect(r).toEqual({ aim: state.enemies[0].id, pick: false });
    const after = useSkill(state, "slash", r.aim, diceResult(3, 4));
    expect(after.enemies[0].hp).toBeLessThan(state.enemies[0].hp);
  });

  it("two or more enemies → ask for a target (unless one was tapped)", () => {
    const state = { enemies: [{ id: "a", hp: 10 }, { id: "b", hp: 10 }] };
    expect(resolveSkillTarget(state, "slash")).toEqual({ aim: null, pick: true });
    expect(resolveSkillTarget(state, "slash", "b")).toEqual({ aim: "b", pick: false });
    // A fallen enemy no longer counts.
    expect(resolveSkillTarget({ enemies: [{ id: "a", hp: 0 }, { id: "b", hp: 3 }] }, "slash")).toEqual({ aim: "b", pick: false });
  });

  it("area and self skills never ask", () => {
    expect(needsEnemyTarget("whirlwind")).toBe(false);
    expect(needsEnemyTarget("guard")).toBe(false);
    expect(needsEnemyTarget("heal")).toBe(false);
    expect(needsEnemyTarget("fireball")).toBe(true);
    const two = { enemies: [{ id: "a", hp: 10 }, { id: "b", hp: 10 }] };
    expect(resolveSkillTarget(two, "guard").pick).toBe(false);
  });
});
