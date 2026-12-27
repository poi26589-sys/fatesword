import { describe, expect, it } from "vitest";
import { diceResult } from "./diceEngine.js";
import { corruptPriest, createCombat, createPlayer, makeSkill } from "./combatEngine.js";
import { learnInto, stackValue, upgradeSkill, rerollKeepingGrowth } from "./skillStacking.js";
import { applyRoadEventChoice } from "./roadEventEngine.js";
import {
  LEGACY_SAVE_KEYS,
  SAVE_KEY,
  buildSave,
  clearSave,
  parseSave,
  readSave,
  saveSummary,
  writeSave,
} from "./saveGame.js";

function memoryStorage() {
  const map = new Map();
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k),
    map,
  };
}

/** Lv.1 → Lv.2 → Lv.3 (goddess ×2 on the last stack). */
function grownSlash() {
  let skills = [makeSkill("slash", diceResult(3, 4)), makeSkill("guard", diceResult(2, 5))];
  skills = learnInto(skills, makeSkill("slash", diceResult(4, 4))).skills;
  skills = learnInto(skills, makeSkill("slash", diceResult(1, 2)), 2).skills;
  return skills;
}

describe("地圖與倍率改版後的舊存檔", () => {
  const save = extra => ({ player: createPlayer("mage", [makeSkill("fireball", diceResult(6, 6))]), route: { chapter: 1, at: "c1-4-1", visited: ["c1-4-1"] }, completed: false, gold: 5, ...extra });
  it("停在營火、但那一步已改成戰鬥：視為走完，不會卡住", () => {
    expect(parseSave(JSON.stringify(buildSave(save())))).toMatchObject({ completed: true, combat: null });
  });
  it("真的打到一半的戰鬥不受影響", () => {
    const combat = createCombat(save().player, "slime");
    expect(parseSave(JSON.stringify(buildSave(save({ combat })))).completed).toBe(false);
  });
  it("舊的 ×2.5／×2.2 卡片讀檔後改用新倍率", () => {
    const raw = buildSave(save());
    const load = multiplier => parseSave(JSON.stringify({ ...raw, player: { ...raw.player, skills: [{ ...raw.player.skills[0], multiplier }] } })).player.skills[0].multiplier;
    expect([2.5, 2.2, 1.5].map(load)).toEqual([2, 1.8, 1.5]);
  });
});

describe("技能成長欄位：疊加、事件、祭壇都不會被洗掉", () => {
  it("Lv.1 疊到 Lv.3 並觸發女神乘法，成長欄位齊全", () => {
    const [slash] = grownSlash();
    expect(slash.level).toBe(3);
    expect(slash.goddessMultiplierCount).toBe(1);
    expect(slash.napMultiplier).toBe(2);
    expect(slash.bonusFlat).toBeGreaterThan(0);
    expect(slash.finalPower).toBeCloseTo(stackValue(slash), 9);
  });

  it("再經過一次隨機事件與祭壇選卡，level 與累積數值完整保留且只升不降", () => {
    const skills = grownSlash();
    const before = { ...skills[0] };
    const player = { ...createPlayer("swordsman"), skills };

    // 隨機事件（v1.0 支線：見習女巫魔藥鍋）不會動到技能的成長欄位
    const event = applyRoadEventChoice(player, "witchPot", "b", { rng: () => 0 });
    const afterEvent = event.player.skills[0];
    expect(afterEvent.level).toBe(before.level);
    expect(afterEvent.goddessMultiplierCount).toBe(1);
    expect(afterEvent.finalPower).toBeCloseTo(before.finalPower, 9);

    // 祭壇選卡：同名技能再疊一次（弱骰也不降框）
    const altar = learnInto(event.player.skills, { ...makeSkill("slash", diceResult(0, 1)), replaceIndex: 0 });
    const afterAltar = altar.skills[0];
    expect(afterAltar.level).toBe(afterEvent.level + 1);
    expect(afterAltar.goddessMultiplierCount).toBe(1);
    expect(afterAltar.bonusFlat).toBeGreaterThanOrEqual(afterEvent.bonusFlat);
    expect(afterAltar.finalPower).toBeGreaterThan(afterEvent.finalPower);
    expect(["normal", "strong"]).toContain(afterAltar.quality);
    // 其他技能完全沒被動到
    expect(altar.skills[1]).toEqual(skills[1]);
  });

  it("牧師黑化：神聖技能上鎖，但已升級技能的 level / bonusFlat 不變", () => {
    const skills = grownSlash();
    const priest = { ...createPlayer("priest"), skills: [skills[0], ...createPlayer("priest").skills] };
    const dark = corruptPriest(priest, [diceResult(3, 4), diceResult(2, 5)]);
    const slash = dark.skills.find(s => s.id === "slash");
    expect(slash).toMatchObject({ level: 3, bonusFlat: skills[0].bonusFlat, goddessMultiplierCount: 1 });
    expect(dark.skills.filter(s => s.locked).length).toBeGreaterThan(0);
  });

  it("已持有的黑暗技能被再次賜予時是疊加而不是重置", () => {
    const lv3 = { ...makeSkill("shadowlash", diceResult(5, 5)), level: 3, bonusFlat: 9 };
    const dark = corruptPriest({ ...createPlayer("priest"), skills: [lv3] }, [diceResult(1, 1), diceResult(2, 2)]);
    const shadow = dark.skills.find(s => s.id === "shadowlash");
    expect(shadow.level).toBe(4);
    expect(stackValue(shadow)).toBeGreaterThan(stackValue(lv3));
  });

  it("戰鬥開場與骰子洗牌（光暗混沌炮）不會重置成長，品質不倒退", () => {
    const skills = grownSlash();
    const combat = createCombat({ ...createPlayer("swordsman"), skills }, 1);
    expect(combat.player.skills[0]).toMatchObject({ level: 3, goddessMultiplierCount: 1 });
    const shuffled = rerollKeepingGrowth(skills[0], diceResult(0, 0));
    expect(shuffled.quality).toBe(skills[0].quality);
    expect(shuffled.level).toBe(3);
    expect(shuffled.finalPower).toBeGreaterThanOrEqual(skills[0].finalPower);
    expect(upgradeSkill(skills[0], diceResult(0, 0)).skill.level).toBeGreaterThanOrEqual(3);
  });

  it("createPlayer 從物件重建技能時保留所有成長欄位", () => {
    const [slash] = grownSlash();
    const rebuilt = createPlayer("swordsman", [slash]).skills[0];
    for (const key of ["level", "bonusFlat", "goddessMultiplierCount", "napMultiplier", "quality"])
      expect(rebuilt[key]).toEqual(slash[key]);
    expect(rebuilt.finalPower).toBeCloseTo(slash.finalPower, 9);
  });
});

describe("自動存檔與續關", () => {
  const run = () => ({
    player: { ...createPlayer("mage"), skills: grownSlash(), hp: 55, items: { sleepPill: 1 } },
    route: { chapter: 1, at: "c1-3-2", visited: ["c1-1-1", "c1-2-1", "c1-3-2"] },
    completed: false,
    combat: null,
    gold: 87,
    eventId: "witchPot",
    pity: { mageShrineFailCount: 2, assassinShrineFailCount: 0 },
  });

  it("存檔包含節點、職業、HP、護盾、金幣、技能成長、組合技、道具與保底計數", () => {
    const save = buildSave(run());
    expect(save).toMatchObject({
      classId: "mage",
      route: { chapter: 1, at: "c1-3-2" },
      gold: 87,
      hp: 55,
      shield: 0,
      items: { sleepPill: 1 },
      pity: { mageShrineFailCount: 2 },
    });
    expect(save.maxHp).toBe(100);
    expect(Array.isArray(save.fusions)).toBe(true);
    expect(save.player.skills[0]).toMatchObject({ level: 3, goddessMultiplierCount: 1 });
  });

  it("寫入 → 重整讀回，技能等級與累積數值一模一樣", () => {
    const store = memoryStorage();
    expect(writeSave(run(), store)).toBe(true);
    expect(store.map.has(SAVE_KEY)).toBe(true);
    const back = readSave(store);
    const original = run().player.skills[0];
    expect(back.player.skills[0].level).toBe(3);
    expect(back.player.skills[0].bonusFlat).toBeCloseTo(original.bonusFlat, 9);
    expect(back.player.skills[0].finalPower).toBeCloseTo(original.finalPower, 9);
    expect(back.gold).toBe(87);
    expect(saveSummary(back)).toBe("初入迷霧森林 3/12 · 法師");
  });

  it("陣亡或抵達魔王城結局時清除存檔，也不會被當成可續關", () => {
    const store = memoryStorage();
    writeSave(run(), store);
    expect(writeSave({ ...run(), player: { ...run().player, hp: 0 } }, store)).toBe(false);
    expect(store.map.has(SAVE_KEY)).toBe(false);
    writeSave(run(), store);
    expect(
      writeSave({ ...run(), route: { chapter: 3, at: "c3-12-1", visited: [] }, completed: true }, store)
    ).toBe(false);
    expect(readSave(store)).toBeNull();
  });

  it("舊版存檔 key 會搬到新 key；clearSave 全部清掉；壞資料回傳 null", () => {
    const store = memoryStorage();
    store.setItem(LEGACY_SAVE_KEYS[0], JSON.stringify(buildSave(run())));
    expect(readSave(store)?.route?.at).toBe("c1-3-2");
    expect(store.map.has(SAVE_KEY)).toBe(true);
    expect(store.map.has(LEGACY_SAVE_KEYS[0])).toBe(false);
    clearSave(store);
    expect(readSave(store)).toBeNull();
    expect(parseSave("{not json")).toBeNull();
    expect(parseSave({ version: 1, node: 3 })).toBeNull();
    // A v1 (linear map) save is not offered after the chapter-map update.
    expect(parseSave({ ...buildSave(run()), version: 1 })).toBeNull();
    expect(parseSave({ ...buildSave(run()), route: { chapter: 9, at: null, visited: [] } })).toBeNull();
  });
});

describe("v0.5 save version bump", () => {
  it("drops a pre-v0.5 (version 2) save instead of loading stale balance", () => {
    const store = memoryStorage();
    store.setItem(
      SAVE_KEY,
      JSON.stringify({ version: 2, player: { classId: "assassin", skills: [] }, route: { chapter: 1, at: null, visited: [] } })
    );
    expect(readSave(store)).toBeNull();
    expect(store.getItem(SAVE_KEY)).toBeNull();
  });
});
