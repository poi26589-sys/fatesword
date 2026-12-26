import { afterEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SKILLS } from "../data/skills.js";
import { MASTERY_QUIPS, MASTERY_RULES } from "../data/masteryQuips.js";
import { SkillCard } from "../components/game/GameUI";
import { createCombat, createPlayer, makeSkill, useSkill } from "./combatEngine.js";
import { diceResult } from "./diceEngine.js";
import { MASTERY_GOAL, chapterLevelCap, gainExp, infuseSkill, learnInto, rerollKeepingGrowth, stackSkill, stackValue, upgradeSkill, withPower } from "./skillStacking.js";
import { buildSave, parseSave } from "./saveGame.js";
import { startRoute } from "./routeMap.js";

afterEach(() => vi.restoreAllMocks());
const card = (id = "slash", dice = [3, 4]) => makeSkill(id, diceResult(...dice));
const lv5 = (extra = {}, id = "slash", dice = [3, 4]) => withPower({ ...card(id, dice), level: 5, bonusFlat: 20, ...extra });
/** One cast in a fresh fight against something that survives it. */
function cast(entry, { chapter = 3, tweak } = {}) {
  const c = createCombat(createPlayer(SKILLS[entry.id].classId, [entry]), 0, { chapter });
  c.enemies.forEach(e => Object.assign(e, { hp: 9999, maxHp: 9999, attack: 0 }));
  tweak?.(c);
  return useSkill(c, entry.id, c.enemies[0].id);
}

describe("技能熟練度 EXP", () => {
  it("3／6／10／15 次施放依序升到 Lv.5，之後傷害凍結", () => {
    let skill = card();
    const at = [];
    for (let n = 1; n <= 60; n++) {
      const r = gainExp(skill, 1);
      if (r.levels) at.push(n);
      if (skill.level === 5) expect(r.after).toBe(r.before);
      skill = r.skill;
    }
    expect(at).toEqual([3, 9, 19, 34]);
    expect(skill).toMatchObject({ level: 5, exp: 0, maxExp: 0, masteryExp: MASTERY_GOAL, masteryUnlocked: true });
    // Practice alone = the table's four middle steps.
    expect(stackValue(skill)).toBe(12 + 4 * 5);
  });
  it("Lv.5 之後，重擲、升級、疊加、灌注、女神加倍都不再加傷害", () => {
    const top = lv5();
    const best = card("slash", [6, 6]);
    for (const skill of [upgradeSkill(top, best).skill, rerollKeepingGrowth(top, best), stackSkill(top, best, 3).skill, infuseSkill(top, best).skill])
      expect(stackValue(skill)).toBe(stackValue(top));
  });
  it("章節上限：滿格先存著，下一章施放 1 次就升級", () => {
    let skill = withPower({ ...card(), level: 3, bonusFlat: 10 });
    skill = gainExp(skill, 40, { cap: chapterLevelCap(1) }).skill;
    expect(skill).toMatchObject({ level: 3, exp: 10, maxExp: 10 });
    expect(gainExp(skill, 1, { cap: chapterLevelCap(2) }).skill).toMatchObject({ level: 4, exp: 1 });
  });
  it("戰利品灌入 +3／+4／+5；一次最多換一次骰面，數值只升不降", () => {
    const rolls = { weak: [1, 2], normal: [3, 4], strong: [5, 6] };
    for (const [q, n] of [["weak", 3], ["normal", 4], ["strong", 5]]) {
      const r = infuseSkill(card(), card("slash", rolls[q]));
      expect(r.gained).toBe(n);
      expect(r.levels).toBe(1);
      expect(r.after).toBeGreaterThan(r.before);
    }
    const kept = infuseSkill(withPower({ ...card(), level: 2 }), card("slash", [5, 6]));
    expect(kept).toMatchObject({ levels: 0, before: 12, after: 12 });
    expect(learnInto([card()], card(), null, { by: "exp" }).result.gained).toBe(4);
    expect(learnInto([card()], card()).result.skill.level).toBe(2);
  });
  it("施放技能 +1；普通攻擊不加", () => {
    expect(cast(card()).player.skills[0].exp).toBe(1);
    const c = createCombat(createPlayer("swordsman", [card()]), 0);
    expect(useSkill(c, "basic", c.enemies[0].id, diceResult(3, 4)).player.skills[0].exp ?? 0).toBe(0);
  });
  it("舊存檔沒有欄位時補 0／false", () => {
    const player = createPlayer("swordsman", [card()]);
    const save = JSON.parse(JSON.stringify(buildSave({ player, route: startRoute(1, 1), completed: true, gold: 0 })));
    const [old] = save.player.skills;
    for (const key of ["exp", "maxExp", "masteryExp", "masteryUnlocked"]) delete old[key];
    expect(parseSave(JSON.stringify(save)).player.skills[0]).toMatchObject({ exp: 0, maxExp: 3, masteryExp: 0, masteryUnlocked: false });
    Object.assign(old, { level: 5, masteryExp: 3 });
    expect(parseSave(JSON.stringify(save)).player.skills[0]).toMatchObject({ level: 5, masteryExp: 3, masteryUnlocked: false });
  });
});

describe("滿級熟練度被動", () => {
  it("滿級再施放 5 次解鎖，且不改變傷害", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    const fresh = cast(lv5({ masteryExp: 4 }));
    expect(fresh.player.skills[0].masteryUnlocked).toBe(true);
    expect(fresh.log.join()).toContain("熟練被動解鎖");
    const plain = cast(lv5()).enemies[0].hp;
    expect(cast(lv5({ masteryUnlocked: true })).enemies[0].hp).toBe(plain);
  });
  it("攻擊技能強效時 +2 金並說台詞；每場最多 3 次", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    const s = lv5({ masteryUnlocked: true }, "slash", [5, 6]);
    const once = cast(s);
    expect(once.player.pendingLoot.flat).toBe(MASTERY_RULES.tipGold);
    expect(once.log.join()).toContain(MASTERY_QUIPS.slash);
    expect(cast(s, { tweak: c => (c.masteryUsed = MASTERY_RULES.perBattle) }).player.pendingLoot?.flat ?? 0).toBe(0);
    expect(cast(lv5({ masteryUnlocked: true })).player.pendingLoot?.flat ?? 0).toBe(0);
  });
  it("輔助技能機率回復 2 HP", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.1);
    const out = cast(lv5({ masteryUnlocked: true }, "guard"), { tweak: c => (c.player.hp = 20) });
    expect(out.log.join()).toContain("回復 2 HP");
  });
  it("每招基礎技能都有熟練吐槽台詞", () => {
    for (const id of Object.keys(SKILLS)) expect(MASTERY_QUIPS[id], id).toBeTruthy();
  });
  it("卡片：進度條、滿級文字與金框", () => {
    const html = skill => renderToStaticMarkup(createElement(SkillCard, { skill, compact: true }));
    expect(html(withPower({ ...card(), level: 2, exp: 2 }))).toContain("2 / 6");
    expect(html(lv5({ masteryExp: 1 }))).toMatch(/✨ 奧義滿級.* 1 \/ 5/);
    expect(html(lv5({ masteryUnlocked: true }))).toMatch(/is-mastered.*熟練被動/);
    expect(html(lv5())).not.toContain("is-mastered");
  });
});
