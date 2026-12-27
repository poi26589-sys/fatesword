import { describe, expect, it } from "vitest";
import { MONSTER_RULES, applyAffinity, monsterMood, monsterStage, monsterTalkBonus, monsterValue, newRomance, romanceOf } from "./affinity.js";
import { applyRoadEventChoice } from "./roadEventEngine.js";
import { createCombat, createPlayer, monsterTip, persuade, persuadeTarget } from "./combatEngine.js";
import { diceResult } from "./diceEngine.js";
import { MONSTER_MOODS, enemyTaunt } from "../data/enemyTaunts.js";
import { SIDE_QUESTS } from "../data/sideQuests.js";
import { clearMedals } from "./endings.js";
import { buildSave, parseSave } from "./saveGame.js";
import { startRoute } from "./routeMap.js";

const hero = () => ({ ...createPlayer("swordsman", []), romance: newRomance() });
const liked = (n, chapter = 1) => applyAffinity(hero(), { monsters: n }, chapter).player;
const fight = (player, key, chapter = 1) => createCombat(player, key, { chapter });

describe("👾 魔物好感度：三章三組", () => {
  it("每章各記各的，範圍 -12..12，不影響其他好感", () => {
    const up = applyAffinity(hero(), { monsters: 2 }, 2);
    expect(up.changes).toEqual([{ id: "monsters", chapter: 2, from: 0, to: 2, delta: 2 }]);
    expect(up.player.romance.monsters).toEqual({ 1: 0, 2: 2, 3: 0 });
    expect(romanceOf(up.player).affinity).toEqual(newRomance().affinity);
    expect(applyAffinity(up.player, { monsters: 99 }, 3).player.romance.monsters).toEqual({ 1: 0, 2: 2, 3: 12 });
  });

  it("舊存檔（沒有欄位或只有單一數字）從 0 開始；新存檔三組都存得回來", () => {
    expect(romanceOf({ romance: { affinity: { lilith: 3 } } }).monsters).toEqual({ 1: 0, 2: 0, 3: 0 });
    expect(romanceOf({ romance: { monsters: 5 } }).monsters).toEqual({ 1: 0, 2: 0, 3: 0 });
    expect(monsterValue({ monsters: 5 }, 1)).toBe(0);
    const player = applyAffinity(applyAffinity(liked(2), { monsters: -1 }, 2).player, { monsters: 3 }, 3).player;
    const save = parseSave(JSON.stringify(buildSave({ player, route: startRoute(2, 1), completed: true, gold: 0 })));
    expect(save.player.romance.monsters).toEqual({ 1: 2, 2: -1, 3: 3 });
  });

  it("奇遇加減對應章節：限定事件看事件，全章節事件看所在章節", () => {
    const value = (id, choice, chapter) =>
      applyRoadEventChoice(hero(), id, choice, { gold: 99, chapter }).player.romance.monsters;
    expect(value("sunglasses", "a", 2)).toEqual({ 1: 0, 2: 2, 3: 0 });
    expect(value("sunglasses", "b", 3)).toEqual({ 1: 0, 2: 0, 3: -1 });
    expect(value("wedding1", "b", 1)).toEqual({ 1: 2, 2: 0, 3: 0 });
    expect(value("wedding2", "b", 1)).toEqual({ 1: 0, 2: 2, 3: 0 });
    expect(value("wedding3", "a", 1)).toEqual({ 1: 0, 2: 0, 3: -1 });
  });

  it("每章都有辦法靠限定奇遇達到友善門檻，選項文字與實際加減一致", () => {
    const names = { 1: "魔物(中式)", 2: "魔物(西式)", 3: "魔物(日式)" };
    for (const ch of [1, 2, 3]) {
      const best = SIDE_QUESTS.filter(q => q.chapters.length === 1 && q.chapters[0] === ch).reduce(
        (sum, q) => sum + Math.max(0, ...q.choices.map(c => (c.outcome ?? c.check?.pass)?.affinity?.monsters ?? 0)), 0);
      expect(best).toBeGreaterThanOrEqual(MONSTER_RULES.friendlyAt);
    }
    for (const q of SIDE_QUESTS)
      for (const c of q.choices) {
        const n = (c.outcome ?? c.check?.pass)?.affinity?.monsters;
        const who = q.chapters.length === 1 ? names[q.chapters[0]] : "本章魔物";
        if (n) expect(c.effect).toContain(`${who} ${n > 0 ? "+" : ""}${n}`);
        else expect(c.effect).not.toMatch(/魔物(\(.式\))? [+-]\d/);
      }
  });

  it("never counts towards the 三方端水 medal", () => {
    expect(clearMedals(liked(12))).toEqual([]);
    expect(monsterStage(2).title).toBe("魔物之友");
  });
});

describe("👾 魔物好感度的門檻效果（只看目前章節）", () => {
  it("≥ 2 嘴遁 +1，≤ -1 嘴遁 -1，中間不變；別章的好感不算", () => {
    expect([-3, -1, 0, 1, 2, 5].map(n => monsterTalkBonus(liked(n), 1))).toEqual([-1, -1, 0, 0, 1, 1]);
    expect([-1, 0, 2].map(n => persuadeTarget(fight(liked(n), "goblin")))).toEqual([10, 9, 8]);
    expect(persuadeTarget(fight(liked(5, 1), "goblin", 2))).toBe(9);
    expect(persuadeTarget(fight(liked(5, 2), "goblin", 2))).toBe(8);
    expect(persuade(fight(liked(2), "goblin"), diceResult(4, 4)).phase).toBe("won");
    expect(persuade(fight(liked(0), "goblin"), diceResult(4, 4)).phase).not.toBe("won");
    expect(persuade(fight(liked(-1), "goblin"), diceResult(4, 5)).phase).not.toBe("won");
  });
  it("≥ 3 換友善台詞，≤ -1 變兇；Boss 與尋仇的魔物照舊", () => {
    expect([-1, 0, 2, 3].map(n => monsterMood(liked(n).romance, 1))).toEqual(["angry", null, null, "friendly"]);
    const line = (key, n, ch = 1) => enemyTaunt(fight(liked(n), key).enemies[0], liked(n).romance, ch);
    expect(MONSTER_MOODS.friendly.map(l => l.open)).toContain(line("goblin", 3));
    expect(MONSTER_MOODS.angry.map(l => l.open)).toContain(line("goblin", -1));
    expect(line("goblin", 3, 2)).toBe(line("goblin", 0));
    for (const key of ["chickenboss", "satanboss", "revengemonkeys", "peepedslime", "debtcollector"])
      for (const n of [3, -1]) expect(line(key, n), key).toBe(line(key, 0));
  });
  it("≥ 3 打贏偶爾 +3 金小費，其他情況沒有", () => {
    const won = (n, ch = 1) => ({ ...fight(liked(n), "goblin", ch), phase: "won" });
    const tip = (state, r) => monsterTip(state, () => r).player.pendingLoot?.flat ?? 0;
    expect(tip(won(3), 0)).toBe(MONSTER_RULES.tipGold);
    expect(tip(won(3), 0.99)).toBe(0);
    expect(tip(won(2), 0)).toBe(0);
    expect(tip(won(3, 2), 0)).toBe(0);
    expect(tip(fight(liked(3), "goblin"), 0)).toBe(0);
  });
  it("說明寫清楚每個門檻，並標出目前生效的", () => {
    const { name, perks } = monsterStage(3, 2);
    expect(name).toBe("魔物(西式)好感度");
    expect(monsterStage(0, 3).name).toBe("魔物(日式)好感度");
    expect(perks.filter(p => p.startsWith("✅"))).toHaveLength(2);
    expect(perks.join()).toMatch(/≥ 2：嘴遁檢定 \+1.*≥ 3：.*3 金小費.*≤ -1：.*嘴遁檢定 -1/);
    expect(monsterStage(0).perks.some(p => p.startsWith("✅"))).toBe(false);
  });
});
