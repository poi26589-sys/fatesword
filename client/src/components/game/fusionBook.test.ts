import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import FusionBook from "./FusionBook";
import { FUSIONS } from "../../data/skills.js";
import { corruptPriest, createPlayer, makeSkill } from "../../systems/combatEngine.js";
import { diceResult } from "../../systems/diceEngine.js";
import { relatedFusions } from "../../systems/fusionHints.js";

const hero = (classId: string, skills: string[] = []): any => ({
  ...createPlayer(classId, []),
  skills: skills.map(id => makeSkill(id, diceResult(3, 4))),
});
const numbers = (player: any) => relatedFusions(player).map(id => FUSIONS.findIndex((f: any) => f.id === id) + 1);

describe("混合終極技圖鑑：預設只看本職相關", () => {
  it("每個職業的預設配方", () => {
    expect(numbers(hero("swordsman"))).toEqual([1, 2, 3]);
    expect(numbers(hero("mage"))).toEqual([1, 4, 5]);
    expect(numbers(hero("priest"))).toEqual([2, 4, 6]);
    expect(numbers(hero("assassin"))).toEqual([3, 5, 6]);
  });
  it("裝備跨職材料技能後，對應配方自動加入；換掉就消失", () => {
    expect(numbers(hero("priest", ["smite", "fireball"]))).toEqual([1, 2, 4, 6]);
    expect(numbers(hero("priest", ["smite", "frost"]))).toEqual([2, 4, 5, 6]);
    expect(numbers(hero("priest", ["smite"]))).toEqual([2, 4, 6]);
  });
  it("黑化牧師保留相關配方，並顯示黑化後的招式名", () => {
    const evil = corruptPriest(hero("priest", ["smite"]));
    expect(evil.evil).toBe(true);
    expect(numbers(evil)).toEqual([2, 4, 6]);
    const html = renderToStaticMarkup(createElement(FusionBook, { player: evil, onClose: () => {} }));
    expect(html).toContain("墮落血腥斬");
    expect(html).not.toContain("聖殿十字斬");
  });
  it("打開時選中「本職相關」，編號不變，並提供「全部 6 招」", () => {
    const html = renderToStaticMarkup(createElement(FusionBook, { player: hero("priest"), onClose: () => {} }));
    expect([...html.matchAll(/recipe-number">(\d+)</g)].map(m => m[1])).toEqual(["02", "04", "06"]);
    expect(html).toMatch(/aria-pressed="true">本職相關（3）</);
    expect(html).toMatch(/aria-pressed="false">全部 6 招</);
    expect(html).toContain("聖光懲擊（或暗影鞭笞） ＋ 影分身亂舞");
  });
});
