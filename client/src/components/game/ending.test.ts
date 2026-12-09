import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import EndingComic, { ENDING_STEPS, EndingCard } from "./EndingComic";
import { ENDING_ACTS, ENDING_TITLE } from "../../data/story.js";
import { createPlayer, getAvailableFusions, makeSkill } from "../../systems/combatEngine.js";
import { diceResult } from "../../systems/diceEngine.js";
import { stackSkill } from "../../systems/skillStacking.js";
import { SCENES } from "./ComicArt";

const noop = () => {};

describe("魔王城真結局（測試版）", () => {
  it("三段式：兩幕漫畫＋結算卡，台詞與狀聲詞符合劇本", () => {
    expect(ENDING_STEPS).toBe(3);
    const [dispel, vow] = ENDING_ACTS;
    expect(dispel.title).toBe("魔力打散・變回普通人！");
    expect(dispel.panels[0].sfx?.replace("\n", "")).toBe("嘭!!（魔力解除!!）");
    expect(dispel.panels[1].emote).toBe("///");
    expect(dispel.panels[1].line).toContain("再也沒有種族隔閡能阻止我了");
    expect(vow.title).toBe("美男子國王別西卜的深情告白與『順便』簽名");
    expect(vow.panels[0].line).toContain("每天批公文腰好酸啊");
    expect(vow.panels[1].narration).toContain("王位自願放棄暨繼承權移交切結書");
    expect(vow.panels[1].line).toContain("別再來打擾我們度蜜月了");
    for (const act of ENDING_ACTS)
      for (const panel of act.panels) expect(SCENES[panel.cast as keyof typeof SCENES]).toBeTruthy();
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
    expect(html).toContain("1 / 3");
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
