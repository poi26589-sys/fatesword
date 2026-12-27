import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import EndingComic, { EndingCard } from "./EndingComic";
import { ENDING_ACTS, ENDING_TITLE } from "../../data/story.js";
import { createPlayer, getAvailableFusions, makeSkill } from "../../systems/combatEngine.js";
import { diceResult } from "../../systems/diceEngine.js";
import { stackSkill } from "../../systems/skillStacking.js";

const noop = () => {};

describe("魔王城真結局（測試版）", () => {
  it("五幕：變回人類 → 登基 → 打包 → 登船 → 總合照，台詞與狀聲詞符合劇本", () => {
    expect(ENDING_ACTS).toHaveLength(5);
    expect(ENDING_ACTS.map(a => a.id)).toEqual(["human", "coronation", "packing", "boarding", "photo"]);
    const [human, coronation, packing, , photo] = ENDING_ACTS;
    expect(human.title).toBe("魔力打散・變回普通人！");
    expect(human.panels[0].sfx?.replace("\n", "")).toBe("嘭!!（魔力解除!!）");
    expect(human.panels[1].line).toContain("再也沒有種族隔閡能阻止我了");
    expect(human.panels[2].line).toContain("每天批公文腰好酸啊");
    expect(coronation.panels[0].narration).toContain("王位自願放棄暨繼承權移交切結書");
    expect(coronation.panels[1].line).toContain("本宮只好忍痛登基了呢");
    expect(packing.panels[1].line).toContain("調漲 10 個銅板");
    expect(photo.title).toContain("全員公費出遊");
  });

  it("開場是第一幕，附「下一幕」與跳到結算", () => {
    const html = renderToStaticMarkup(
      createElement(EndingComic, {
        player: createPlayer("mage"),
        gold: 42,
        fusions: [],
        onReplay: noop,
        onClose: noop,
      })
    );
    expect(html).toContain("【魔力打散・變回普通人！】");
    expect(html).toContain("1 / 5");
    expect(html).toContain("下一幕");
    expect(html).toContain("跳到結算");
  });

  it("結算卡列出職業、技能欄（含 Lv 與 💤）、組合技、金幣與再玩一局", () => {
    const slash = makeSkill("slash", diceResult(3, 4));
    const stacked = stackSkill(slash, slash, 2).skill;
    const player = createPlayer("swordsman", [stacked, makeSkill("fireball", diceResult(2, 3))]);
    const fusions = getAvailableFusions(player);
    const html = renderToStaticMarkup(
      createElement(EndingCard, { player, gold: 77, fusions, onReplay: noop, onClose: noop })
    );
    expect(html).toContain(ENDING_TITLE);
    expect(html).toContain("劍士");
    expect(html).toContain("重劈斬");
    expect(html).toContain("Lv.2");
    expect(html).toContain("💤×2");
    expect(html).toContain("【烈焰魔劍】");
    expect(html).toContain("剩餘金幣 77");
    expect(html).toContain("再玩一局（挑戰其他職業或組合技）");
  });
});
