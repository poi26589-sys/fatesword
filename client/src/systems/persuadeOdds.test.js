import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import PersuadeButton from "../components/game/PersuadeButton";
import { blessedRoll } from "./blackMarket.js";
import { takeFate } from "./fate.js";
import { rollChance } from "./persuadeOdds.js";
import { RollEngine } from "./rollEngine.js";

/** What the page really does for one 嘴遁 roll, many times over. */
const simulate = (target, player, layers, n = 60000) => {
  let won = 0;
  for (let i = 0; i < n; i++) {
    const roll = blessedRoll(new RollEngine({ fumbleCount: layers }).roll(), player);
    if (takeFate(player, roll).roll.total >= target) won++;
  }
  return won / n;
};

describe("嘴遁成功率：0～6 骰子的真實機率", () => {
  it("沒有任何加成時是 49 種組合裡的 15 / 10 / 6 / 3 種", () => {
    expect([8, 9, 10, 11].map(t => Math.round(rollChance(t) * 49))).toEqual([15, 10, 6, 3]);
  });
  it("失手保底、四葉草、聖光祝福與預定命運都跟實際擲骰一致", () => {
    const cases = [
      [8, {}, 0], [9, {}, 2], [8, {}, 3], [8, { items: { cloverBrooch: 1 } }, 0], [8, { holy: true }, 1],
      [8, { fate: ["floor7"] }, 0], [10, { fate: ["high"] }, 0], [8, { fate: ["low"] }, 0], [8, { fate: ["zero", "high"] }, 0],
    ];
    for (const [target, player, layers] of cases)
      expect(Math.abs(rollChance(target, player, layers) - simulate(target, player, layers)), JSON.stringify([target, player, layers])).toBeLessThan(0.015);
  });
  it("按鈕顯示目前門檻與成功率；好感改變門檻時標出原本的數字", () => {
    const view = (base, target, note) =>
      renderToStaticMarkup(createElement(PersuadeButton, { goal: { base, target }, chance: rollChance(target), note, disabled: false, onClick: () => {} }));
    expect(view(8, 8, "")).toContain("💬 嘴遁 ≥ 8 (31%)");
    expect(view(8, 8, "")).not.toContain("原 ≥");
    expect(view(10, 8, "降低難度")).toMatch(/is-easier"><span>👾好感 <\/span>原 ≥ 10/);
    expect(view(8, 9, "提高難度")).toMatch(/is-harder"><span>👾討厭 <\/span>原 ≥ 8/);
  });
});
