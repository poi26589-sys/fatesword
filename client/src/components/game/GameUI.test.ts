import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AnomalyBadge, DiceResult, SkillCard } from "./GameUI";
import { ASSETS, avatarFor, portraitFor } from "./assets";
import { makeSkill } from "../../systems/combatEngine.js";
import { diceResult } from "../../systems/diceEngine.js";

const html = (element: any) => renderToStaticMarkup(element);

describe("Amerime 卡牌接線", () => {
  it("邪惡牧師自動改用黑化立繪，其他職業不受污染", () => {
    expect(portraitFor({ classId: "priest", evil: true })).toBe(
      ASSETS.priestevil
    );
    expect(portraitFor({ classId: "priest" })).toBe(ASSETS.priest);
    expect(portraitFor({ classId: "mage", evil: true })).toBe(ASSETS.mage);
    expect(avatarFor({ classId: "priest", evil: true })).toContain("avatars/priestevil.webp");
    for (const id of ["swordsman", "mage", "priest", "assassin"]) expect(avatarFor({ classId: id })).toContain(`avatars/${id}.webp`);
    expect(Object.keys(ASSETS)).toHaveLength(9); // + diceAltar 命運雙骰魔法陣 + v1.2 titleCover
  });
  it("雙零卡片改名、寫清打空與原融合材料", () => {
    const card = html(
      createElement(SkillCard, { skill: makeSkill("slash", diceResult(0, 0)) })
    );
    expect(card).toContain("丟生雞蛋");
    expect(card).toContain("打空");
    expect(card).toContain("原技能：重劈斬");
    expect(card).toContain("anomaly-egg");
    expect(card).toContain("♠");
  });
  it("同調與神明偏愛卡帶詞綴，非對子預覽不帶異常", () => {
    expect(
      html(
        createElement(SkillCard, {
          skill: makeSkill("fireball", diceResult(3, 3)),
        })
      )
    ).toContain("雙倍施法");
    expect(
      html(
        createElement(SkillCard, { skill: makeSkill("heal", diceResult(6, 6)) })
      )
    ).toContain("神明偏愛");
    expect(html(createElement(AnomalyBadge, { dice: [2, 4] }))).toBe("");
  });
  it("骰子結果保留實際兩骰面與總和，滾動時隱藏未確定詞綴", () => {
    const roll = diceResult(6, 6);
    const settled = html(createElement(DiceResult, { roll }));
    expect(settled).toContain("神明偏愛");
    expect(settled).toContain("12");
    expect(
      html(createElement(DiceResult, { roll, rolling: true }))
    ).not.toContain("神明偏愛");
  });
});
