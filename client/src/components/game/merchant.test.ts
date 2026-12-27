import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SkillCard } from "./GameUI";
import MerchantShop, { MerchantPrompt } from "./MerchantShop";
import { diceResult } from "../../systems/diceEngine.js";
import { makeSkill } from "../../systems/combatEngine.js";
import { stackSkill } from "../../systems/skillStacking.js";
import { withBanana } from "../shrines/MageShrine";
import { withFlyerBonus } from "../shrines/AssassinShrine";

const noop = () => {};
const shopProps = (extra: any = {}) => ({
  shop: { shelf: ["sleepPill", "daifuku", "copyScroll"], sold: [], refreshesLeft: 1 },
  gold: 30,
  player: { skills: [makeSkill("slash", diceResult(3, 4))] },
  note: "",
  picking: false,
  pendingSkill: null,
  onBuy: noop,
  onRefresh: noop,
  onLeave: noop,
  onPickSkill: noop,
  onCancelPick: noop,
  onReplace: noop,
  onDiscard: noop,
  ...extra,
});

describe("技能卡：等級與女神睡著徽章", () => {
  it("技能卡在品質旁顯示 Lv；女神乘法後顯示 💤×2", () => {
    const base = makeSkill("slash", diceResult(3, 4));
    const lv1 = renderToStaticMarkup(createElement(SkillCard, { skill: base, compact: true }));
    expect(lv1).toContain(" · Lv.1");
    const napped = stackSkill(base, base, 2).skill;
    const html = renderToStaticMarkup(createElement(SkillCard, { skill: napped, compact: true }));
    expect(html).toContain(" · Lv.2");
    expect(html).toContain("nap-badge");
    expect(html).toContain("💤×2");
    expect(html).toContain("預估傷害 24");
  });
});

describe("黑市介面", () => {
  it("頂級純金灌鉛骰組標示本輪限購 1 次，普通版沒有標籤", () => {
    const view = (id: string) => renderToStaticMarkup(createElement(MerchantShop, shopProps({ shop: { shelf: [id], sold: [], refreshesLeft: 1 } })));
    expect(view("goldenDie")).toContain("本輪限購 1 次");
    expect(view("loadedDie")).not.toContain("限購");
  });

  it("買不起的商品按鈕變灰停用，買得起的可以點", () => {
    const html = renderToStaticMarkup(createElement(MerchantShop, shopProps()));
    expect(html).toContain("金幣不足（65）");
    expect(html).toContain("購買 20 金");
    expect(html).toMatch(/<button class="merchant-buy" disabled="">金幣不足（65）/);
    expect(html).toContain("刷新貨架（15 金 · 剩 1 次）");
    expect(html).toContain("別跟撒旦說是我賣給你的");
  });

  it("v1.0 吃醋後 108 本出現在雙刃劍專區，討債加價會顯示", () => {
    const html = renderToStaticMarkup(
      createElement(
        MerchantShop,
        shopProps({
          gold: 60,
          shop: {
            shelf: ["daifuku"],
            sold: ["stampSet"],
            refreshesLeft: 1,
            surcharge: 5,
            gifts: ["stampSet", "catPillow"],
            specials: ["loveBook"],
          },
        })
      )
    );
    expect(html).toContain("皇家好感度禮物專區");
    expect(html).toContain("皇家黑名單加價 +5 金");
    expect(html).toContain("已送出");
    expect(html).toContain("45 金"); // 108 本 40 + 5
    expect(html).toContain("雙刃劍專區");
    expect(html).toContain("is-chain");
  });

  it("雙刃劍專區沒有未售出的商品時整區隱藏", () => {
    const view = (specials: string[], sold: string[]) =>
      renderToStaticMarkup(
        createElement(MerchantShop, shopProps({ shop: { shelf: ["daifuku"], sold, refreshesLeft: 1, gifts: [], specials } }))
      );
    expect(view([], [])).not.toContain("雙刃劍專區");
    expect(view(["timecard"], ["timecard"])).not.toContain("雙刃劍專區");
    expect(view(["timecard"], [])).toContain("雙刃劍專區");
  });

  it("已售出顯示 SOLD 狀態；刷新次數用完時刷新鈕停用", () => {
    const html = renderToStaticMarkup(
      createElement(
        MerchantShop,
        shopProps({
          gold: 200,
          shop: { shelf: ["sleepPill", "daifuku", "flyer"], sold: ["daifuku"], refreshesLeft: 0 },
        })
      )
    );
    expect(html).toContain("is-sold");
    expect(html).toContain("已售出");
    expect(html).toMatch(/<button class="merchant-btn" disabled="">.*刷新貨架/);
  });

  it("複製卷軸：列出已裝備技能供選擇", () => {
    const html = renderToStaticMarkup(createElement(MerchantShop, shopProps({ picking: true })));
    expect(html).toContain("技能複製卷軸");
    expect(html).toContain("複製疊加");
  });

  it("路邊巧遇提示有「逛逛黑市」與「直接趕路」", () => {
    const html = renderToStaticMarkup(createElement(MerchantPrompt, { onVisit: noop, onSkip: noop }));
    expect(html).toContain("路邊巧遇旅行商人！");
    expect(html).toContain("逛逛黑市");
    expect(html).toContain("直接趕路");
  });
});

describe("黑市道具帶進試煉", () => {
  it("香蕉皮：雞速再慢 20%、多 4 秒", () => {
    const next = withBanana({ seconds: 20, speedMultiplier: 1 }, true);
    expect(next.seconds).toBe(24);
    expect(next.speedMultiplier).toBeCloseTo(0.8);
    expect(withBanana({ seconds: 20, speedMultiplier: 1 }, false).seconds).toBe(20);
  });
  it("假傳單：下次刺客試煉多 1 張", () => {
    expect(withFlyerBonus({ flyers: 2 }, 1).flyers).toBe(3);
    expect(withFlyerBonus({ flyers: 2 }, 0).flyers).toBe(2);
  });
});
